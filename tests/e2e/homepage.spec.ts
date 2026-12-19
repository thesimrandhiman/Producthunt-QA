import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home-page';
import { ProductPage } from './pages/product-page';
import { SearchPage } from './pages/search-page';

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await new HomePage(page).open();
  });

  test("opens the product page for today's top launch", async ({ page }) => {
    const launch = new HomePage(page).launch(1);
    const product = new ProductPage(page);
    const name = await launch.name();
    const tagline = await launch.tagline.innerText();

    await launch.link.click();

    // The page heading can differ, because one product can have several launches.
    await expect(page).toHaveURL(ProductPage.url);
    await expect(product.main).toContainText(name);
    await expect(product.main).toContainText(tagline);
  });

  test('finds a product through search', async ({ page }) => {
    await new HomePage(page).search('Raycast');
    await expect(page).toHaveURL(SearchPage.url);

    await new SearchPage(page).result('Raycast').click();

    await expect(page).toHaveURL(/\/products\/raycast$/);
    await expect(new ProductPage(page).name).toHaveText('Raycast');
  });
});
