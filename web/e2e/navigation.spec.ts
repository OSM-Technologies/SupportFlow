import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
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
              byTechnician: [{ technicianId: 'tech1', count: 5 }],
              byMonth: [{ month: '2026-07', count: 10 }],
              userStats: { total: 5, byRole: [{ role: 'ADMIN', count: 1 }, { role: 'TECHNICIAN', count: 2 }, { role: 'USER', count: 2 }] },
              resolutionRate: 50,
              avgResolutionDays: 3.5,
            },
            incidents: {
              items: [{
                id: 'inc-1', title: 'Test Incident', description: 'Description', category: 'Software',
                priority: 'MEDIUM', status: 'PENDING', createdById: 'user-1', assignedToId: null,
                createdBy: { id: 'user-1', name: 'Test User', email: 'user@test.com', role: 'USER' },
                assignedTo: null, comments: [],
                createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
              }],
              total: 1, page: 1, limit: 10, totalPages: 1,
            },
            users: {
              items: [
                { id: '1', email: 'admin@supportflow.com', name: 'Admin', role: 'ADMIN', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
                { id: '2', email: 'tecnico@supportflow.com', name: 'Tecnico', role: 'TECHNICIAN', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
              ],
              total: 2, page: 1, limit: 10, totalPages: 2,
            },
            technicians: [
              { id: 'tech1', email: 'tech@test.com', name: 'Tech User', role: 'TECHNICIAN', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            ],
          },
        }),
      });
    });
  });

  test('should render sidebar navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('text=SupportFlow').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Incidencias' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Usuarios' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reportes' })).toBeVisible();
  });

  test('should show user info in header', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByText('Admin').first()).toBeVisible({ timeout: 10000 });
  });

  test('should navigate to incidents page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByRole('link', { name: 'Incidencias' }).click();
    await expect(page).toHaveURL(/\/incidents/, { timeout: 10000 });
  });

  test('should navigate to users page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByRole('link', { name: 'Usuarios' }).click();
    await expect(page).toHaveURL(/\/users/, { timeout: 10000 });
  });

  test('should navigate to reports page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.getByRole('link', { name: 'Reportes' }).click();
    await expect(page).toHaveURL(/\/reports/, { timeout: 10000 });
  });

  test('should log out and redirect to login', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.locator('text=Admin').first().click();
    await page.getByText('Cerrar sesion').click();
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
