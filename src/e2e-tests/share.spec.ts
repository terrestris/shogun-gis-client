import {
  test,
  expect
} from '@playwright/test';

import {
  closeWelcomeScreen,
  switchLanguage
} from './helpers';

const share = async (page: any, context: any) => {
  const whatsAppButton = page.getByLabel('whats-app');
  await expect(whatsAppButton).toBeVisible();

  const mailButton = page.getByLabel('mail');
  await expect(mailButton).toBeVisible();

  const copyButton = page.getByLabel('copy');
  await expect(copyButton).toBeVisible();

  const permalinkUrlInput = page.getByLabel('permalink-url');
  await expect(permalinkUrlInput).toBeVisible();

  const whatsAppPromise = context.waitForEvent('page');
  await whatsAppButton.click();
  const whatsApp = await whatsAppPromise;
  await expect(whatsApp).toHaveURL(/whatsapp.com/);
  whatsApp.close();

  await page.waitForLoadState('networkidle');

  const url = await permalinkUrlInput.locator('input').inputValue();
  await expect(url.length).toBeGreaterThan(0);

  await page.goto(`${url}`);
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');

  await expect(page.locator('body')).toBeVisible();
};

test.use({
  storageState: './src/e2e-tests/.auth/admin.json'
});

test('share', async ({
  page,
  context
}) => {

  await page.goto(process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`);
  await closeWelcomeScreen(page);

  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Share' }).click();
  await share(page, context);
});
