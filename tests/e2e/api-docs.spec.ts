import { test, expect } from '@playwright/test';
import { API_URL } from '../api/client';
import { ApiDocsPage } from './pages/api-docs-page';

test('API docs show the endpoint that the API tests use', async ({ page }) => {
  const docs = new ApiDocsPage(page);
  await docs.open();

  await expect(docs.endpoint(API_URL)).toBeVisible();
});
