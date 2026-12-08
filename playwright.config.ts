import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: true,
  use: { baseURL: 'http://localhost:5173', viewport: { width: 390, height: 844 }, launchOptions: { channel: 'chrome' }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  reporter: 'list',
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
});
