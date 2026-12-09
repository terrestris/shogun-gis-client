import {
  test,
  expect,
  type Page
} from '@playwright/test';
import { resolve } from 'path';

import {
  closeWelcomeScreen,
  switchLanguage,
  getCanvasDrawCount,
  setupCanvasSpy,
  resetCanvasDrawCount
} from './helpers';

test.use({ storageState: './src/e2e-tests/.auth/admin.json' });

const GEOJSON = resolve('src/e2e-tests/additional-files/download-example.geojson');

const drawUpload = async (page: Page) => {
  const uploadButton = page.getByRole('button', {
    name: 'draw-upload',
    exact: true
  });
  await expect(uploadButton).toBeEnabled();
  await uploadButton.click();

  const [fileChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByText('Click or drag file to this').click()
  ]);

  await page.waitForTimeout(500);
  await resetCanvasDrawCount(page);
  expect(await getCanvasDrawCount(page)).toBe(0);

  await fileChooser.setFiles(GEOJSON);
  await expect(page.getByText('Successfully imported the features')).toBeVisible({ timeout: 10000 });

  await page.waitForTimeout(500);
  await expect.poll(() => getCanvasDrawCount(page)).toBeGreaterThan(0);
};

test('draw-upload', async ({ page }) => {
  await setupCanvasSpy(page);
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawUpload(page);
});

