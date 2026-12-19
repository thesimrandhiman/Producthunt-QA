import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  static readonly url = /\/products\/[^/?]+/;

  readonly name: Locator;
  private readonly main: Locator;

  constructor(page: Page) {
    this.main = page.getByRole('main');
    this.name = page.getByRole('heading', { level: 1 });
  }

  text(value: string): Locator {
    return this.main.getByText(value, { exact: true }).first();
  }
}
