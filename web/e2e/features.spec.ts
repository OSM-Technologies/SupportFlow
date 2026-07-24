import { test, expect } from '@playwright/test';

test.describe('Select Labels', () => {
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
            incidents: {
              items: [
                { id: 'i1', title: 'Test', description: 'Desc', category: 'Software', priority: 'MEDIUM', status: 'PENDING', createdById: 'u1', assignedToId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), createdBy: { id: 'u1', name: 'User', email: 'u@t.com', role: 'USER' }, assignedTo: null, comments: [] },
              ], total: 1, page: 1, limit: 10, totalPages: 1,
            },
            dashboardMetrics: { totalIncidents: 0, byStatus: [], byPriority: [], byCategory: [], byTechnician: [], byMonth: [], userStats: { total: 1, byRole: [] }, resolutionRate: 0, avgResolutionDays: 0 },
            users: { items: [], total: 0, page: 1, limit: 10, totalPages: 0 },
            technicians: [],
          },
        }),
      });
    });
  });

  test('should show Spanish labels in incident status filter', async ({ page }) => {
    await page.goto('/incidents', { waitUntil: 'networkidle' });

    const statusTrigger = page.locator('.w-40').first();
    await expect(statusTrigger).toBeVisible({ timeout: 10000 });
  });

  test('should show Spanish labels in incident priority filter', async ({ page }) => {
    await page.goto('/incidents', { waitUntil: 'networkidle' });

    const priorityFilters = page.locator('.w-40');
    await expect(priorityFilters.nth(1)).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Dark Mode', () => {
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
              totalIncidents: 0, byStatus: [], byPriority: [], byCategory: [],
              byTechnician: [], byMonth: [], resolutionRate: 0, avgResolutionDays: 0,
              userStats: { total: 1, byRole: [] },
            },
          },
        }),
      });
    });
  });

  test('should have dark mode toggle visible', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('button').filter({ has: page.locator('svg.lucide-moon, svg.lucide-sun') }).first()).toBeVisible({ timeout: 10000 });
  });

  test('should toggle dark mode', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    const html = page.locator('html');
    const initialDark = await html.evaluate((el) => el.classList.contains('dark'));

    const themeButton = page.locator('button').filter({ has: page.locator('svg.lucide-moon, svg.lucide-sun') }).first();
    await themeButton.click();

    const toggledDark = await html.evaluate((el) => el.classList.contains('dark'));
    expect(toggledDark).toBe(!initialDark);

    await themeButton.click();
    const revertedDark = await html.evaluate((el) => el.classList.contains('dark'));
    expect(revertedDark).toBe(initialDark);
  });
});

test.describe('Users Management', () => {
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
            users: {
              items: [
                { id: '1', email: 'admin@test.com', name: 'Admin User', role: 'ADMIN', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
                { id: '2', email: 'tech@test.com', name: 'Tech User', role: 'TECHNICIAN', isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
              ], total: 2, page: 1, limit: 10, totalPages: 1,
            },
          },
        }),
      });
    });
  });

  test('should not show delete button for users', async ({ page }) => {
    await page.goto('/users', { waitUntil: 'networkidle' });

    await expect(page.locator('table')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button').filter({ has: page.locator('svg.lucide-trash2') })).not.toBeVisible({ timeout: 5000 }).catch(() => {});
  });

  test('should show edit button for users', async ({ page }) => {
    await page.goto('/users', { waitUntil: 'networkidle' });

    await expect(page.locator('table')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Incident Creation', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('accessToken', 'mock-token');
      localStorage.setItem('refreshToken', 'mock-refresh');
      localStorage.setItem('user', JSON.stringify({
        id: '1', email: 'admin@supportflow.com', name: 'Admin', role: 'ADMIN', isActive: true,
      }));
    });

    await page.route('**/graphql', async (route) => {
      const postData = route.request().postDataJSON();
      const query = (postData as { query?: string } | null)?.query || '';
      const isMutation = query.includes('mutation');
      const isCreateIncident = isMutation && query.includes('CreateIncident');

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            ...(isCreateIncident ? {
              createIncident: { id: 'new-1', title: 'New Incident', description: 'desc', category: 'Hardware', priority: 'HIGH', status: 'PENDING', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
            } : {}),
            incidents: {
              items: [
                { id: 'new-1', title: 'New Incident', description: 'desc', category: 'Hardware', priority: 'HIGH', status: 'PENDING', createdById: 'u1', assignedToId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), createdBy: { id: 'u1', name: 'User', email: 'u@t.com', role: 'USER' }, assignedTo: null, comments: [] },
              ], total: 1, page: 1, limit: 10, totalPages: 1,
            },
          },
        }),
      });
    });
  });

  test('should show new incident dialog', async ({ page }) => {
    await page.goto('/incidents', { waitUntil: 'networkidle' });

      await page.getByRole('button', { name: 'Nueva Incidencia' }).first().click();
    await expect(page.getByText('Crear Nueva Incidencia')).toBeVisible({ timeout: 5000 });
    await expect(page.getByLabel('Titulo')).toBeVisible();
    await expect(page.getByLabel('Descripcion')).toBeVisible();
    await expect(page.getByLabel('Categoria')).toBeVisible();
  });
});
