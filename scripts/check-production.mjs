import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const root = resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
async function filesUnder(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? filesUnder(resolve(dir, e.name)) : [resolve(dir, e.name)]))).flat();
}
const files = await filesUnder(root);
const bytes = (await Promise.all(files.map(async f => gzipSync(await readFile(f)).length))).reduce((a,b) => a+b, 0);
assert(bytes < 300 * 1024, `Production bundle exceeds 300 KiB gzipped: ${bytes}`);
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const target = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!target.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try { res.writeHead(200, { 'Content-Type': types[extname(target)] ?? 'application/octet-stream' }); res.end(await readFile(target)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('request', req => requests.push(req.url()));
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.getByRole('button', { name: 'Get Started', exact: true }).count(), 1);
  const initialRequests = requests.length;
  await page.getByRole('navigation').getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'Begin trip', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Apples', exact: true }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Aisle 4, Dairy, items remaining', exact: true }).click();
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  assert.deepEqual(errors, []);
  assert.equal(requests.length, initialRequests, 'Unexpected network requests after initial load');
  assert(requests.every(url => url.startsWith(base) || url.startsWith('data:')), 'External runtime request detected');
  console.log(`Production verified: ${(bytes / 1024).toFixed(1)} KiB total gzipped, no console errors, no external requests, no additional requests during shopping.`);
} finally {
  await browser?.close();
  await new Promise(r => server.close(r));
}
