import { test, type Page } from '@playwright/test';

/** Opens a page, or skips the test if Cloudflare blocks the browser. */
export async function openOrSkip(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);

  // Cloudflare sets this header when it serves a bot check instead of the page.
  test.skip(
    response?.headers()['cf-mitigated'] === 'challenge',
    `Blocked by Cloudflare bot check: ${path} was not tested`
  );
}
