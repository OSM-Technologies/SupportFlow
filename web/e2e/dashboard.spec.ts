import { test, expect } from '@playwright/test';

test.describe('Dashboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('accessToken', 'mock-token');
      localStorage.setItem('refreshToken', 'mock-refresh');
      localStorage.setItem('user', JSON.stringify({
        id: '1', email: 'admin@supportflow.com', name: 'Admin', role: 'ADMIN', isActive: true,
      }));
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
                { status: 'PENDING', count: 3 }, { status: 'IN_PROGRESS', count: 2 },
                { status: 'RESOLVED', count: 4 }, { status: 'CLOSED', count: 1 },
              ],
              byPriority: [
                { priority: 'LOW', count: 2 }, { priority: 'MEDIUM', count: 5 },
                { priority: 'HIGH', count: 2 }, { priority: 'CRITICAL', count: 1 },
              ],
              byCategory: [{ category: 'Software', count: 10 }],
              byTechnician: [{ technicianId: 'tech1a1b2c', count: 5 }],
              byMonth: [
                { month: '2026-01', count: 2 }, { month: '2026-02', count: 3 },
                { month: '2026-03', count: 5 }, { month: '2026-04', count: 4 },
                { month: '2026-05', count: 6 }, { month: '2026-06', count: 8 },
                { month: '2026-07', count: 10 },
              ],
              userStats: { total: 5, byRole: [{ role: 'ADMIN', count: 1 }, { role: 'TECHNICIAN', count: 2 }, { role: 'USER', count: 2 }] },
              resolutionRate: 50,
              avgResolutionDays: 3.5,
            },
          },
        }),
      });
    });
  });

  test('should display glassmorphism metric cards', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Total').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Abiertas').first()).toBeVisible();
    await expect(page.getByText('Resueltas').first()).toBeVisible();
    await expect(page.getByText('Criticas').first()).toBeVisible();
  });

  test('should display chart panels', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Por Estado')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Por Prioridad')).toBeVisible();
    await expect(page.getByText('Indicadores')).toBeVisible();
  });

  test('should display key indicators', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByText('Tasa de resolucion')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Total usuarios')).toBeVisible();
  });

  test('should hide dashboard link for USER role', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('user', JSON.stringify({
        id: '3', email: 'usuario@supportflow.com', name: 'Usuario', role: 'USER', isActive: true,
      }));
    });

    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('link', { name: 'Dashboard' })).not.toBeVisible({ timeout: 10000 });
  });
});
