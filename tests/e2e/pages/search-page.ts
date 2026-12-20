import type { Locator, Page } from '@playwright/test';

export class SearchPage {
  static readonly url = /\/search\?q=/;

  constructor(private readonly page: Page) {}

  /** The result with exactly this product name, so "Framer" doesn't match "Framer Studio". */
  result(name: string): Locator {
    return this.page
      .getByRole('main')
      .getByRole('button')
      .filter({ has: this.page.getByText(name, { exact: true }) });
  }
}
