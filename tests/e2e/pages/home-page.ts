import type { Page } from '@playwright/test';
import { LaunchCard } from './launch-card';
import { openOrSkip } from './open-or-skip';

export class HomePage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await openOrSkip(this.page, '/');
  }

  /** Today's launch at a given rank, starting from 1. */
  launch(rank: number): LaunchCard {
    return new LaunchCard(this.page, rank);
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
