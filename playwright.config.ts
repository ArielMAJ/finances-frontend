import { defineConfig, devices } from '@playwright/test';

/** Uses the website and the API that already run in this computer, with `docker compose up` in both repositories */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env['CI'],
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  retries: process.env['CI'] ? 1 : 0,
  use: {
    baseURL: process.env['BASE_URL'] ?? 'http://localhost:4200',
    locale: 'pt-BR',
    colorScheme: 'light',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
