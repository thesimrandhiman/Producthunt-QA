import { test, expect } from '@playwright/test';
import { LeaderboardPage } from './pages/leaderboard-page';
import { ProductPage } from './pages/product-page';

test('launch details match between the leaderboard and the product page', async ({
  page,
}) => {
  const leaderboard = new LeaderboardPage(page);
  const launch = leaderboard.launch(1);
  const product = new ProductPage(page);
  await leaderboard.openDay('2025/11/4');
  const name = await launch.name();
  const tagline = await launch.tagline.innerText();

  await launch.link.click();

  await expect(page).toHaveURL(ProductPage.url);
  await expect(product.name).toHaveText(name);
  await expect(product.text(tagline)).toBeVisible();
});
