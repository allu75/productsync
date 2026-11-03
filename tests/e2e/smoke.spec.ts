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
  const users = [
    {
      userId: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
      active: true,
      createdAt: '2026-11-03T18:00:00.000Z',
      updatedAt: '2026-11-03T18:00:00.000Z',
    },
  ];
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
        users,
      }),
    });
  });
  await page.route('**/api/admin/users/*/status', async (route) => {
    const target = users.find((entry) => entry.userId === 'operator-1');
    if (!target) {
      await route.fulfill({ status: 404, body: '' });
      return;
    }
    target.active = false;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user: target }),
    });
  });
  await page.route('**/api/admin/users', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback();
      return;
    }
    const created = {
      userId: 'operator-1',
      email: 'operator@example.com',
      role: 'operator',
      active: true,
      createdAt: '2026-11-03T19:00:00.000Z',
      updatedAt: '2026-11-03T19:00:00.000Z',
    } as const;
    users.push(created);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ user: created }),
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

  await page.getByRole('button', { name: 'Opret bruger' }).click();
  await page.getByLabel('E-mail', { exact: true }).fill('operator@example.com');
  await page.getByLabel('Adgangskode', { exact: true }).fill('long-password');
  await page.getByLabel('Gentag adgangskode').fill('long-password');
  await page.getByRole('button', { name: 'Opret konto' }).click();
  await expect(
    userTable.getByText('operator@example.com', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Deaktivér' }).click();
  await expect(
    page.getByRole('heading', { name: 'Deaktivér bruger?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Ja, deaktivér bruger' }).click();
  await expect(
    userTable.getByText('Deaktiveret', { exact: true }),
  ).toBeVisible();
});
