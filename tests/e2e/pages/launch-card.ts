import type { Locator, Page } from '@playwright/test';

/** One launch in a ranked list, on the homepage or a leaderboard. */
export class LaunchCard {
  readonly link: Locator;
  readonly tagline: Locator;
  readonly voteButton: Locator;

  /** Ranks start from 1. The homepage repeats them for older days, so use the first match. */
  constructor(page: Page, rank: number) {
    const rankedLink = page.getByRole('link', { name: new RegExp(`^${rank}\\. `) });
    const card = page
      .getByRole('main')
      .locator('section')
      .filter({ has: rankedLink })
      .first();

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
