import { readFile } from 'node:fs/promises';

import {
  test,
  expect,
  type Page
} from '@playwright/test';

import {
  closeWelcomeScreen,
  switchLanguage
} from './helpers';

test.use({ storageState: './src/e2e-tests/.auth/admin.json' });

const drawPoint = async (page: Page, exportPath: string) => {
  const pointButton = page.getByRole('button', {
    name: 'Point',
    exact: true
  });
  await expect(pointButton).toBeEnabled();
  await pointButton.click();

  await page.mouse.move(500, 300, { steps: 5 });
  await page.mouse.click(500, 300);

  await pointButton.click();

  const exportButton = page.getByRole('button', {
    name: 'Export',
    exact: true
  });
  await expect(exportButton).toBeEnabled();

  const downloadPromise = page.waitForEvent('download');
  await exportButton.click();
  await (await downloadPromise).saveAs(exportPath);

  const geojson = JSON.parse(await readFile(exportPath, 'utf-8'));

  expect(geojson.type).toBe('FeatureCollection');
  expect(geojson.features).toHaveLength(1);
  expect(geojson.features[0].geometry.type).toBe('Point');
  expect(geojson.features[0].geometry.coordinates).toHaveLength(2);
};

test('draw-point', async ({ page }, testInfo) => {
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawPoint(page, testInfo.outputPath('point.geojson'));
});
