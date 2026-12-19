import type { Locator, Page } from '@playwright/test';

export class TopicPage {
  readonly productLinks: Locator;

  constructor(private readonly page: Page) {
    this.productLinks = page
      .getByRole('main')
      .getByRole('listitem')
      .locator('a[href^="/products/"]');
  }

  headingFor(topic: string): Locator {
    return this.page.getByRole('heading', {
      level: 1,
      name: topic,
      exact: true,
    });
  }
}
