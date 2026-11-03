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

test('shows the administrator user list', async ({ page }) => {
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        user: {
          userId: 'admin-1',
          email: 'admin@example.com',
          role: 'admin',
        },
      }),
    });
  });
  await page.route('**/api/admin/users', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users: [
          {
            userId: 'admin-1',
            email: 'admin@example.com',
            role: 'admin',
            active: true,
            createdAt: '2026-11-03T18:00:00.000Z',
            updatedAt: '2026-11-03T18:00:00.000Z',
          },
        ],
      }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Brugere' }).click();
  await expect(page.getByRole('heading', { name: 'Brugere' })).toBeVisible();
  const userTable = page.getByRole('table');
  await expect(
    userTable.getByText('admin@example.com', { exact: true }),
  ).toBeVisible();
  await expect(userTable.getByText('Aktiv', { exact: true })).toBeVisible();
});
