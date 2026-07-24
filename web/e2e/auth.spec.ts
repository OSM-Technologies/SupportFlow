import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle' });

    await expect(page.locator('text=SupportFlow').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByLabel('Correo electronico')).toBeVisible();
    await expect(page.getByLabel('Contrasena')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Iniciar sesion' })).toBeVisible();
  });

  test('should show form elements on login page', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle' });

    await expect(page.getByLabel('Correo electronico')).toBeVisible({ timeout: 10000 });
    await expect(page.getByLabel('Contrasena')).toBeVisible();
  });

  test('should redirect to login when not authenticated', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });
});
