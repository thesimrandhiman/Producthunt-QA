import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// The ranking test calls the API. Bun loads .env itself, but VS Code does not.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  // Live product pages can take more than the default 5 seconds to open.
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'https://www.producthunt.com',
    // Product Hunt marks elements with data-test, not Playwright's default data-testid.
    testIdAttribute: 'data-test',
    // Recorded for passing tests too, so reviewers can see each run in the HTML report.
    trace: 'on',
    screenshot: 'on',
    video: {
      mode: 'on',
      size: { width: 1280, height: 720 },
      // Draws the pointer, the click point and a box around each element used.
      show: {
        actions: {
          duration: 800,
          cursor: 'pointer',
          style: {
            point:
              'width: 24px; height: 24px; border-radius: 50%; background: rgba(255, 0, 0, 0.6)',
            highlight: 'outline: 3px solid red; background: rgba(255, 0, 0, 0.12)',
            title: 'font-size: 18px',
          },
        },
      },
    },
  },
  projects: [
    {
      name: 'chromium',
      // Runs headless tests in the full Chromium browser, the same one headed mode
      // uses, instead of Playwright's smaller headless shell.
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
});