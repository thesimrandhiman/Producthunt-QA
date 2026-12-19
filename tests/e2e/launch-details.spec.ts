import { test, expect } from '@playwright/test';
import { LeaderboardPage } from './pages/leaderboard-page';
import { ProductPage } from './pages/product-page';
import { TopicPage } from './pages/topic-page';

test.describe('Launch details', () => {
  test.beforeEach(async ({ page }) => {
    await new LeaderboardPage(page).openDay('2025/11/4');
  });

  test('match between the leaderboard and the product page', async ({
    page,
  }) => {
    const launch = new LeaderboardPage(page).launch(1);
    const product = new ProductPage(page);
    const name = await launch.name();
    const tagline = await launch.tagline.innerText();

    await launch.link.click();

    await expect(page).toHaveURL(ProductPage.url);
    await expect(product.name).toHaveText(name);
    await expect(product.text(tagline)).toBeVisible();
  });

  test('lead to the products in a topic', async ({ page }) => {
    const topicLink = new LeaderboardPage(page).launch(1).topicLinks.first();
    const topic = await topicLink.innerText();

    // Topic links open in a new tab.
    const newTab = page.waitForEvent('popup');
    await topicLink.click();
    const topicPage = new TopicPage(await newTab);

    await expect(topicPage.headingFor(topic)).toBeVisible();
    await expect(topicPage.productLinks.first()).toBeVisible();
  });
});
