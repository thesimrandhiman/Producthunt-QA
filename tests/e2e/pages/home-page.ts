import type { Page } from '@playwright/test';
import { openOrSkip } from './open-or-skip';

export class HomePage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await openOrSkip(this.page, '/');
  }

  async openDailyLeaderboard(): Promise<void> {
    await this.page
      .getByRole('navigation', { name: 'Main Navigation' })
      .getByRole('link', { name: 'Launches', exact: true })
      .click();
  }
}
