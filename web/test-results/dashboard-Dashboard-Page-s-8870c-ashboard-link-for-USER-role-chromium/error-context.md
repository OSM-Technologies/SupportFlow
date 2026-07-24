# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard.spec.ts >> Dashboard Page >> should hide dashboard link for USER role
- Location: e2e/dashboard.spec.ts:71:3

# Error details

```
Error: expect(locator).not.toBeVisible() failed

Locator:  getByRole('link', { name: 'Dashboard' })
Expected: not visible
Received: visible
Timeout:  10000ms

Call log:
  - Expect "not toBeVisible" with timeout 10000ms
  - waiting for getByRole('link', { name: 'Dashboard' })
    20 × locator resolved to <a href="/" aria-current="page" data-status="active" class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors bg-primary text-primary-foreground active">…</a>
       - unexpected value "visible"

```

```yaml
- link "Dashboard":
  - /url: /
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Dashboard Page', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     await page.addInitScript(() => {
  6  |       localStorage.setItem('accessToken', 'mock-token');
  7  |       localStorage.setItem('refreshToken', 'mock-refresh');
  8  |       localStorage.setItem('user', JSON.stringify({
  9  |         id: '1', email: 'admin@supportflow.com', name: 'Admin', role: 'ADMIN', isActive: true,
  10 |       }));
  11 |     });
  12 | 
  13 |     await page.route('**/graphql', async (route) => {
  14 |       await route.fulfill({
  15 |         status: 200,
  16 |         contentType: 'application/json',
  17 |         body: JSON.stringify({
  18 |           data: {
  19 |             dashboardMetrics: {
  20 |               totalIncidents: 10,
  21 |               byStatus: [
  22 |                 { status: 'PENDING', count: 3 }, { status: 'IN_PROGRESS', count: 2 },
  23 |                 { status: 'RESOLVED', count: 4 }, { status: 'CLOSED', count: 1 },
  24 |               ],
  25 |               byPriority: [
  26 |                 { priority: 'LOW', count: 2 }, { priority: 'MEDIUM', count: 5 },
  27 |                 { priority: 'HIGH', count: 2 }, { priority: 'CRITICAL', count: 1 },
  28 |               ],
  29 |               byCategory: [{ category: 'Software', count: 10 }],
  30 |               byTechnician: [{ technicianId: 'tech1a1b2c', count: 5 }],
  31 |               byMonth: [
  32 |                 { month: '2026-01', count: 2 }, { month: '2026-02', count: 3 },
  33 |                 { month: '2026-03', count: 5 }, { month: '2026-04', count: 4 },
  34 |                 { month: '2026-05', count: 6 }, { month: '2026-06', count: 8 },
  35 |                 { month: '2026-07', count: 10 },
  36 |               ],
  37 |               userStats: { total: 5, byRole: [{ role: 'ADMIN', count: 1 }, { role: 'TECHNICIAN', count: 2 }, { role: 'USER', count: 2 }] },
  38 |               resolutionRate: 50,
  39 |               avgResolutionDays: 3.5,
  40 |             },
  41 |           },
  42 |         }),
  43 |       });
  44 |     });
  45 |   });
  46 | 
  47 |   test('should display glassmorphism metric cards', async ({ page }) => {
  48 |     await page.goto('/', { waitUntil: 'networkidle' });
  49 | 
  50 |     await expect(page.getByText('Total').first()).toBeVisible({ timeout: 10000 });
  51 |     await expect(page.getByText('Abiertas').first()).toBeVisible();
  52 |     await expect(page.getByText('Resueltas').first()).toBeVisible();
  53 |     await expect(page.getByText('Criticas').first()).toBeVisible();
  54 |   });
  55 | 
  56 |   test('should display chart panels', async ({ page }) => {
  57 |     await page.goto('/', { waitUntil: 'networkidle' });
  58 | 
  59 |     await expect(page.getByText('Por Estado')).toBeVisible({ timeout: 10000 });
  60 |     await expect(page.getByText('Por Prioridad')).toBeVisible();
  61 |     await expect(page.getByText('Indicadores')).toBeVisible();
  62 |   });
  63 | 
  64 |   test('should display key indicators', async ({ page }) => {
  65 |     await page.goto('/', { waitUntil: 'networkidle' });
  66 | 
  67 |     await expect(page.getByText('Tasa de resolucion')).toBeVisible({ timeout: 10000 });
  68 |     await expect(page.getByText('Total usuarios')).toBeVisible();
  69 |   });
  70 | 
  71 |   test('should hide dashboard link for USER role', async ({ page }) => {
  72 |     await page.addInitScript(() => {
  73 |       localStorage.setItem('user', JSON.stringify({
  74 |         id: '3', email: 'usuario@supportflow.com', name: 'Usuario', role: 'USER', isActive: true,
  75 |       }));
  76 |     });
  77 | 
  78 |     await page.goto('/', { waitUntil: 'networkidle' });
  79 | 
> 80 |     await expect(page.getByRole('link', { name: 'Dashboard' })).not.toBeVisible({ timeout: 10000 });
     |                                                                     ^ Error: expect(locator).not.toBeVisible() failed
  81 |   });
  82 | });
  83 | 
```