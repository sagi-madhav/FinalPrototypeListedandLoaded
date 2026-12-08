import { test, expect, type Page } from '@playwright/test';

async function startTrip(page: Page) {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: 'List', exact: true }).click();
  await page.getByRole('button', { name: 'Begin trip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Produce', exact: true })).toBeVisible();
}
async function checkAisle(page: Page) {
  while (await page.getByRole('checkbox', { checked: false }).count()) await page.getByRole('checkbox', { checked: false }).first().click();
}
async function advance(page: Page) { await page.getByRole('button', { name: /^NEXT:/ }).click(); }

test('brand returns Home from regular and trip screens while preserving resumable progress', async ({ page }) => {
  await page.goto('/');
  const brand = page.getByRole('button', { name: 'Listed & Loaded home', exact: true });
  for (const tile of [/Store Layout View map/, /Create List Create new/]) {
    await page.getByRole('button', { name: tile }).click();
    await brand.click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByRole('heading', { name: /Good groceries/ })).toBeVisible();
  }
  await startTrip(page);
  await page.getByRole('checkbox', { name: 'Apples', exact: true }).click();
  await advance(page);
  await page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true }).click();
  await brand.click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('button', { name: /Pick up where you left off/ })).toContainText('1/16');
  await page.reload();
  await expect(page).toHaveURL(/#\/$/);
  await page.getByRole('button', { name: /Pick up where you left off/ }).click();
  await expect(page).toHaveURL(/#\/trip\/stop\/meat\/map$/);
  await expect(page.locator('.count-badge')).toHaveText('1/16');
  await page.getByRole('navigation').getByRole('button', { name: 'Aisle view', exact: true }).click();
  await page.getByRole('button', { name: 'View full list', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Apples', exact: true })).toBeChecked();
  await brand.click();
  await expect(page).toHaveURL(/#\/$/);
  await page.getByRole('button', { name: /Pick up where you left off/ }).click();
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  await brand.click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('button', { name: /Pick up where you left off/ })).toContainText('1/16');
});

test('brand pauses presenter autoplay when returning Home', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto('/?demo=1');
  await page.getByRole('button', { name: /^Autoplay trip/ }).click();
  await expect(page.getByRole('heading', { name: 'Produce', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Listed & Loaded home', exact: true }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('button', { name: /^Autoplay trip/ })).toBeVisible();
  const progress = await page.getByRole('button', { name: /Pick up where you left off/ }).textContent();
  // Wait beyond one autoplay tick to catch an uncleared timer changing the trip.
  await page.waitForTimeout(1400);
  await expect(page.getByRole('button', { name: /Pick up where you left off/ })).toHaveText(progress!);
  await expect(page).toHaveURL(/#\/$/);
});

test('Path A: import, route preview, 15/16 review, retain tahini', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Get Started', exact: true }).click();
  await page.getByRole('button', { name: /Import Import a list/ }).click();
  await page.getByRole('button', { name: /Use sample list/ }).click();
  await page.getByRole('button', { name: 'Import list', exact: true }).click();
  await expect(page.locator('.item-name').first()).toHaveText('Milk');
  await expect(page.locator('.item-row')).toHaveCount(16);
  await page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Create route', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Route preview', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Begin trip', exact: true }).click();
  for (const aisle of ['Produce', 'Meat', 'Frozen', 'Dairy', 'Chips', 'Italian', 'Bakery']) {
    await expect(page.getByRole('heading', { name: aisle, exact: true })).toBeVisible();
    await checkAisle(page); await advance(page);
  }
  await page.getByRole('checkbox', { name: 'Cereal', exact: true }).click();
  await page.getByRole('button', { name: "Can't find Tahini", exact: true }).click();
  await page.getByRole('button', { name: /Keep for later Move/ }).click();
  await advance(page);
  await checkAisle(page);
  await expect(page.getByRole('region', { name: /Soft drinks, 15 of 16 collected/ })).toBeVisible();
  await page.getByRole('button', { name: 'All done!', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Items collected', exact: true })).toBeVisible();
  await expect(page.getByText('Tahini', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Finish without Tahini', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'That’s a wrap.', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back to home', exact: true }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('.item-row')).toHaveCount(1);
  await expect(page.locator('.item-name')).toHaveText('Tahini');
  expect(errors).toEqual([]);
});

test('Path B: collect out of order, correct tahini and verify saved store correction', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('button', { name: 'View full list', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Pasta', exact: true }).click();
  await page.getByRole('button', { name: 'View Tahini in Aisle 7', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Cereal', exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Can't find Tahini", exact: true }).click();
  await page.getByRole('button', { name: /Found it somewhere else Save/ }).click();
  await page.getByRole('button', { name: 'Found in Aisle 8', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Tahini is in Aisle 8');
  await expect(page.locator('.count-badge')).toHaveText('2/16');
  await page.getByRole('button', { name: 'View full list', exact: true }).click();
  await checkAisle(page);
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  await expect(page.locator('.count-badge')).toHaveText('16/16');
  await page.getByRole('button', { name: 'Finish trip', exact: true }).click();
  await page.getByRole('button', { name: 'Back to home', exact: true }).click();
  await page.getByRole('button', { name: /Store Locator Find supported stores/ }).click();
  await expect(page.getByText('Corrections saved here: 1', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Corrections saved here: 1', { exact: true })).toBeVisible();
});

test('skip, refresh, undo, missing-item actions and keyboard sheet focus', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('checkbox', { name: 'Potatoes', exact: true }).click();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Meat', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Produce', exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Potatoes', exact: true })).toBeChecked();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Produce', exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Potatoes', exact: true })).toBeChecked();
  await page.getByRole('button', { name: "Can't find Apples", exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  for (let i=0;i<7;i++) { await page.keyboard.press('Tab'); await expect(page.getByRole('dialog')).toContainText('Out of stock'); expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: "Can't find Apples", exact: true }).click();
  await page.getByRole('button', { name: /Out of stock Keep/ }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByText('Out of stock', { exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  await expect(page.getByText('Still on your list', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Apples', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Missing items', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Where was it?', exact: true })).toBeVisible();
});

test('editor, duplicate handling, unknown aisle, removal and undo, add mid-trip', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Get Started', exact: true }).click();
  await page.getByRole('button', { name: /Create List Create new shopping list/ }).click();
  await page.getByRole('button', { name: 'Create new list', exact: true }).click();
  await expect(page.locator('.item-row')).toHaveCount(16);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('textbox', { name: 'Add a grocery item', exact: true }).fill('milk');
  await page.getByRole('button', { name: 'Add item', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Already on your list');
  await page.getByRole('textbox', { name: 'Add a grocery item', exact: true }).fill('Birthday candles');
  await page.getByRole('button', { name: 'Add item', exact: true }).click();
  await page.getByRole('button', { name: 'Assign to Aisle 8', exact: true }).click();
  await page.getByRole('button', { name: 'Remove Milk', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.getByRole('button', { name: 'Save list', exact: true }).click();
  await expect(page.locator('.item-row')).toHaveCount(17);
  await page.getByRole('button', { name: 'Begin trip', exact: true }).click();
  await page.getByRole('button', { name: 'View full list', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search groceries', exact: true }).fill('Honey');
  await page.getByRole('button', { name: 'Add “Honey”', exact: true }).click();
  await expect(page.locator('.list-banner > span')).toHaveText('18');
  await expect(page.getByRole('checkbox', { name: 'Honey', exact: true })).toBeVisible();
});

test('scan is local and simulated, with an editable recognized result', async ({ page }) => {
  await page.goto('/#/new/scan');
  await page.locator('input[type=file]').setInputFiles({ name: 'paper-list.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8V0AAAAASUVORK5CYII=', 'base64') });
  await expect(page.getByRole('status')).toContainText('Reading your list');
  await expect(page.getByRole('textbox', { name: 'Review and edit your items', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Use this list', exact: true }).click();
  await expect(page.locator('.item-row')).toHaveCount(16);
});

test('mobile and desktop presenter screens fit without horizontal overflow', async ({ page }) => {
  for (const width of [320, 390, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?demo=1');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width >= 900) {
      await expect(page.getByRole('heading', { name: 'Demo essentials', exact: true })).toBeVisible();
      await page.getByRole('combobox', { name: 'Jump to a screen', exact: true }).selectOption('/trip/review');
      await expect(page.locator('.count-badge')).toHaveText('15/16');
      await page.getByRole('button', { name: /^Reset demo/ }).click();
    } else await expect(page.locator('.presenter-panel')).not.toBeVisible();
  }
});

test('map jump, empty aisle feedback, search jump, missing-item return and deferred requeue', async ({ page }) => {
  await startTrip(page);
  await page.getByRole('navigation').getByRole('button', { name: 'Map', exact: true }).click();
  await page.getByRole('button', { name: 'Aisle 6, Aisle 6, no remaining items', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Nothing on your list in Aisle 6');
  await page.getByRole('button', { name: 'Aisle 4, Dairy, items remaining', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dairy', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Milk', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search groceries', exact: true }).fill('Tahini');
  await page.getByRole('button', { name: /Tahini Cereal Aisle 7/ }).click();
  await expect(page.getByRole('heading', { name: 'Cereal', exact: true })).toBeVisible();
  await page.getByRole('button', { name: "Can't find Tahini", exact: true }).click();
  await page.getByRole('button', { name: /Keep for later Move/ }).click();
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  await page.getByRole('button', { name: 'Return to map', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Produce', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Meat', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Meat', exact: true })).toBeVisible();
  await expect(page.locator('.count-badge')).toHaveText('1/16');
});

test('unavailable localStorage still permits a complete shopping interaction', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, 'getItem', { value: () => { throw new Error('Storage denied'); } });
    Object.defineProperty(Storage.prototype, 'setItem', { value: () => { throw new Error('Storage denied'); } });
  });
  await startTrip(page);
  await page.getByRole('checkbox', { name: 'Apples', exact: true }).click();
  await expect(page.locator('.count-badge')).toHaveText('1/16');
  await page.getByRole('button', { name: 'End trip', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Items collected', exact: true })).toBeVisible();
});

test('presenter keyboard beats, all screen jumps, event export, and autoplay', async ({ page }) => {
  test.setTimeout(50_000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?demo=1&log=1');
  await page.keyboard.press(']');
  await expect(page.getByRole('heading', { name: 'Import your list', exact: true })).toBeVisible();
  await page.keyboard.press('[');
  await expect(page.getByRole('heading', { name: /Good groceries/ })).toBeVisible();
  const jumps = page.getByRole('combobox', { name: 'Jump to a screen', exact: true });
  const values = await jumps.locator('option').evaluateAll(options => options.map(o => (o as HTMLOptionElement).value).filter(Boolean));
  for (const value of values) {
    await jumps.selectOption(value);
    if (value === 'sheet') { await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); }
    else await expect(page.locator('main')).not.toBeEmpty();
  }
  await jumps.selectOption('/trip/stop/produce');
  await page.getByRole('checkbox', { name: 'Apples', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export session log/ }).click();
  expect((await download).suggestedFilename()).toBe('listed-loaded-session.json');
  await page.getByRole('button', { name: /^Reset demo/ }).click();
  await page.getByRole('button', { name: /^Autoplay trip/ }).click();
  await expect(page.getByRole('heading', { name: 'Items collected', exact: true })).toBeVisible({ timeout: 35_000 });
  await expect(page.locator('.count-badge')).toHaveText('16/16');
  expect(errors).toEqual([]);
});
