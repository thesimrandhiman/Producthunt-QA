import type { Locator, Page } from '@playwright/test';
import { openOrSkip } from './open-or-skip';

export class HomePage {
  /**
   * The first launch in today's list. Product Hunt hides ranks and vote counts for
   * part of the day, so this doesn't rely on a "1." before the name.
   */
  readonly firstLaunch: Locator;

  constructor(private readonly page: Page) {
    this.firstLaunch = page
      .getByRole('main')
      .locator('a[href^="/products/"]')
      .filter({ hasText: /\S/ })
      .first();
  }

  async open(): Promise<void> {
    await openOrSkip(this.page, '/');
  }

  /** The first launch's name, without its rank if one is shown. */
  async firstLaunchName(): Promise<string> {
    return (await this.firstLaunch.innerText()).replace(/^\d+\. /, '').trim();
  }

  async search(text: string): Promise<void> {
    // The header box is read-only. Clicking it opens the real search box.
    await this.page.getByRole('textbox', { name: 'Search', exact: true }).click();
    const input = this.page.getByPlaceholder('Search for products, launches, or people...');
    await input.fill(text);
    await input.press('Enter');
  }

  async openDailyLeaderboard(): Promise<void> {
    await this.page
      .getByRole('navigation', { name: 'Main Navigation' })
      .getByRole('link', { name: 'Launches', exact: true })
      .click();
  }
}
