import type { Locator, Page } from '@playwright/test';
import { LaunchCard } from './launch-card';
import { openOrSkip } from './open-or-skip';

export class LeaderboardPage {
  readonly heading: Locator;
  /** Ranked names in page order, such as "1. Floqer". */
  readonly launchLinks: Locator;
  private readonly main: Locator;

  constructor(private readonly page: Page) {
    this.main = page.getByRole('main');
    this.heading = page.getByRole('heading', { level: 1 });
    this.launchLinks = this.main.getByRole('link', { name: /^\d+\. / });
  }

  /** Opens one day's ranking. The path is year/month/day, such as "2025/11/4". */
  async openDay(day: string): Promise<void> {
    await openOrSkip(this.page, `/leaderboard/daily/${day}`);
  }

  /** The launch at a given rank, starting from 1. */
  launch(rank: number): LaunchCard {
    return new LaunchCard(this.page, rank);
  }

  async chooseDayOfMonth(day: number): Promise<void> {
    await this.main.getByRole('link', { name: `${day}`, exact: true }).click();
  }

  async choosePeriod(period: 'Weekly' | 'Monthly'): Promise<void> {
    await this.main.getByRole('link', { name: period, exact: true }).click();
  }
}
