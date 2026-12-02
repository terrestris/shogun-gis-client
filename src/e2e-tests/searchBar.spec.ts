import {
  test
} from '@playwright/test';

import { closeWelcomeScreen } from './helpers';

const searchBar = async (page: any) => {
  await page.getByLabel('search-field').locator('input').fill('Bonn');
  await page.getByText('Bonn, North Rhine-Westphalia, Germany').first().click({ delay: 500 });
  await page.waitForLoadState('networkidle');
};

test.use({
  storageState: './src/e2e-tests/.auth/admin.json'
});

test('search-bar', async ({
  page
}) => {

  await page.goto(process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`);
  await closeWelcomeScreen(page);

  await page.waitForLoadState('networkidle');

  await searchBar(page);
});
