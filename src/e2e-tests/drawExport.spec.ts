import { readFile } from 'node:fs/promises';

import {
  test,
  expect,
  type Page
} from '@playwright/test';

import {
  closeWelcomeScreen,
  switchLanguage,
  getCanvasDrawCount,
  setupCanvasSpy
} from './helpers';

test.use({ storageState: './src/e2e-tests/.auth/admin.json' });

const readGeoJson = async (path: string) => JSON.parse(await readFile(path, 'utf-8'));

const exportFeatures = async (page: Page, path: string) => {
  const exportButton = page.getByRole('button', {
    name: 'Export',
    exact: true
  });
  await expect(exportButton).toBeEnabled();

  const downloadPromise = page.waitForEvent('download');
  await exportButton.click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toMatch(/\.geojson$/);
  await download.saveAs(path);
  return readGeoJson(path);
};

test('draw-export', async ({ page }, testInfo) => {
  await setupCanvasSpy(page);
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();

  const rectangleButton = page.getByRole('button', {
    name: 'Rectangle',
    exact: true
  });
  await expect(rectangleButton).toBeEnabled();
  await rectangleButton.click();

  await page.mouse.click(500, 300);
  await page.mouse.click(400, 500);
  await rectangleButton.click();

  const exportedPath = testInfo.outputPath('export-1.geojson');
  const exported = await exportFeatures(page, exportedPath);

  expect(exported.type).toBe('FeatureCollection');
  expect(exported.features).toHaveLength(1);
  const { geometry } = exported.features[0];
  expect(geometry.type).toBe('Polygon');
  expect(geometry.coordinates[0]).toHaveLength(5);

  await page.reload();
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();

  const uploadButton = page.getByRole('button', {
    name: 'draw-upload',
    exact: true
  });
  await expect(uploadButton).toBeVisible();
  await uploadButton.click();

  const [fileChooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByText('Click or drag file to this').click()
  ]);

  await page.waitForTimeout(500);
  const before = await getCanvasDrawCount(page);

  await fileChooser.setFiles(exportedPath);
  await expect(page.getByText('Successfully imported the features')).toBeVisible();

  await expect.poll(() => getCanvasDrawCount(page)).toBeGreaterThan(before);

  const reExported = await exportFeatures(page, testInfo.outputPath('export-2.geojson'));
  expect(reExported.features).toHaveLength(1);
  expect(reExported.features[0].geometry).toEqual(geometry);
});
