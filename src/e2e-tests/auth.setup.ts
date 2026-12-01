import {
  test as setup
} from '@playwright/test';

const adminFile = './src/e2e-tests/.auth/admin.json';

if (process.env.HOST && !process.env.HOST.includes('8080')) {
  setup('authenticate as admin', async ({ page }) => {

    await page.goto('/admin');

    if (await page.getByLabel('Username or email').isVisible()) {
      await page.getByLabel('Username or email').fill(`${process.env.ADMIN_LOGIN}`);
      await page.getByLabel('Password', { exact: true }).fill(`${process.env.ADMIN_PASSWORD}`);
      await page.getByRole('button', {
        name: 'Sign in'
      }).click();

      await page.waitForURL('/admin/**', { timeout: 15000 });
      await page.waitForLoadState('networkidle');

      await page.waitForSelector('.header-logo');

      await page.context().storageState({
        path: adminFile
      });
    }
  });
}
// More Users can be added here
