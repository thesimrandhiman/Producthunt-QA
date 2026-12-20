import type { Locator, Page } from '@playwright/test';

/** One launch on a leaderboard. */
export class LaunchCard {
  readonly link: Locator;
  readonly tagline: Locator;
  readonly voteButton: Locator;

  /** Ranks start from 1. */
  constructor(page: Page, rank: number) {
    const rankedLink = page.getByRole('link', { name: new RegExp(`^${rank}\\. `) });
    const card = page
      .getByRole('main')
      .locator('section')
      .filter({ has: rankedLink });

    this.link = card.getByRole('link', { name: /^\d+\. / });
    // The tagline has no role or label, so find it by its place after the name.
    this.tagline = card.locator('span:has(> a[href^="/products/"]) + span');
    this.voteButton = card.locator('[data-test="vote-button"]');
  }

  /** The launch name without its rank, so "1. Floqer" becomes "Floqer". */
  async name(): Promise<string> {
    return (await this.link.innerText()).replace(/^\d+\. /, '').trim();
  }
}
