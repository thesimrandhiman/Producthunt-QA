import type { Locator, Page } from '@playwright/test';

export class ApiDocsPage {
  constructor(private readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto('https://api.producthunt.com/v2/docs');
  }

  /** The first match, because the docs repeat the endpoint. */
  endpoint(url: string): Locator {
    return this.page.getByRole('main').getByText(url, { exact: true }).first();
  }
}
