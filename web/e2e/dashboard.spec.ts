import { test, expect } from '@playwright/test';

test.describe('Dashboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('accessToken', 'mock-token');
      localStorage.setItem('refreshToken', 'mock-refresh');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: '1',
          email: 'admin@supportflow.com',
          name: 'Admin',
          role: 'ADMIN',
          isActive: true,
        }),
      );
    });

    await page.route('**/graphql', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            dashboardMetrics: {
              totalIncidents: 10,
              byStatus: [
                { status: 'PENDING', count: 3 },
                { status: 'IN_PROGRESS', count: 2 },
                { status: 'RESOLVED', count: 4 },
                { status: 'CLOSED', count: 1 },
              ],
              byPriority: [
                { priority: 'LOW', count: 2 },
                { priority: 'MEDIUM', count: 5 },
                { priority: 'HIGH', count: 2 },
                { priority: 'CRITICAL', count: 1 },
              ],
              byCategory: [{ category: 'Software', count: 10 }],
              byTechnician: [{ technicianId: 'tech1a1b2c', count: 5 }],
              byMonth: [{ month: '2026-07', count: 10 }],
              userStats: { total: 5, byRole: [{ role: 'ADMIN', count: 1 }, { role: 'TECHNICIAN', count: 2 }, { role: 'USER', count: 2 }] },
              resolutionRate: 50,
              avgResolutionDays: 3.5,
            },
          },
        }),
      });
    });
  });

  test('should display dashboard heading', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 10000 });
  });

  test('should display metric cards', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Total Incidencias')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Abiertas').first()).toBeVisible();
    await expect(page.getByText('Resueltas').first()).toBeVisible();
    await expect(page.getByText('Criticas').first()).toBeVisible();
  });

  test('should display chart sections', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Incidencias por Estado')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Incidencias por Prioridad')).toBeVisible();
  });

  test('should display key indicators', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Tasa de resolucion')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Total usuarios')).toBeVisible();
  });

  test('should hide dashboard link for USER role', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: '3',
          email: 'usuario@supportflow.com',
          name: 'Usuario',
          role: 'USER',
          isActive: true,
        }),
      );
    });

    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('link', { name: 'Dashboard' })).not.toBeVisible({ timeout: 10000 });
  });
});
