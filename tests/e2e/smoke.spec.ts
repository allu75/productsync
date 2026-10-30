import { expect, test } from '@playwright/test';

test('shows the ProductSync foundation', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'ProductSync' }),
  ).toBeVisible();
});
