import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home-page';
import { ProductPage } from './pages/product-page';
import { SearchPage } from './pages/search-page';

test.describe('Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await new HomePage(page).open();
  });

  test("opens the product page for today's first launch", async ({ page }) => {
    const home = new HomePage(page);
    const name = await home.firstLaunchName();
    const path = await home.firstLaunch.getAttribute('href');

    await home.firstLaunch.click();

    await expect(page).toHaveURL((url) => url.pathname === path);
    // The page heading can differ, because one product can have several launches.
    await expect(new ProductPage(page).main).toContainText(name);
  });

  test('finds Framer through search and opens its page', async ({ page }) => {
    await new HomePage(page).search('Framer');

    const framer = new SearchPage(page).result('Framer');
    await expect(page).toHaveURL(SearchPage.url);
    await expect(framer).toBeVisible();

    await framer.click();

    await expect(page).toHaveURL(/\/products\/framer$/);
    await expect(new ProductPage(page).name).toHaveText('Framer');
  });
});
