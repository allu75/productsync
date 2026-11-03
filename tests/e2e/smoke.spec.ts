import { expect, test } from '@playwright/test';

test('shows the ProductSync login', async ({ page }) => {
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({ status: 401, body: '' });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ProductSync' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Log ind' })).toBeVisible();
  await expect(page.getByLabel('E-mail')).toBeVisible();
  await expect(page.getByLabel('Adgangskode')).toBeVisible();
});
