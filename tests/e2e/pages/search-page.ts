import type { Locator, Page } from '@playwright/test';

export class SearchPage {
  static readonly url = /\/search\?q=/;

  constructor(private readonly page: Page) {}

  /** The result for a product. Its button text starts with the product name. */
  result(name: string): Locator {
    return this.page
      .getByRole('main')
      .locator('[data-test^="spotlight-result-product-"]')
      .filter({ has: this.page.getByText(name, { exact: true }) });
  }
}
