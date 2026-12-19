import type { Locator, Page } from '@playwright/test';
import { openOrSkip } from './open-or-skip';

/** One launch in the ranking. */
export class LaunchCard {
  readonly link: Locator;
  readonly tagline: Locator;
  readonly voteButton: Locator;
  readonly topicLinks: Locator;

  constructor(card: Locator) {
    this.link = card.getByRole('link', { name: /^\d+\. / });
    // The tagline has no role or label, so find it by its place after the name.
    this.tagline = card.locator('span:has(> a[href^="/products/"]) + span');
    this.voteButton = card.locator('[data-test="vote-button"]');
    this.topicLinks = card.locator('a[href^="/topics/"]');
  }

  /** The launch name without its rank, so "1. Floqer" becomes "Floqer". */
  async name(): Promise<string> {
    return (await this.link.innerText()).replace(/^\d+\. /, '').trim();
  }
}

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
    return new LaunchCard(
      this.main.locator('section').filter({
        has: this.page.getByRole('link', { name: new RegExp(`^${rank}\\. `) }),
      })
    );
  }

  async chooseDayOfMonth(day: number): Promise<void> {
    await this.main.getByRole('link', { name: `${day}`, exact: true }).click();
  }

  async choosePeriod(period: 'Weekly' | 'Monthly'): Promise<void> {
    await this.main.getByRole('link', { name: period, exact: true }).click();
  }
}
