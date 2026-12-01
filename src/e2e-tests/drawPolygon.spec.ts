import {
  test,
  expect,
  type Page
} from '@playwright/test';

import {
  closeWelcomeScreen,
  switchLanguage,
  getCanvasDrawCount,
  setupCanvasSpy,
  resetCanvasDrawCount
} from './helpers';

test.use({ storageState: './src/e2e-tests/.auth/admin.json' });

const drawPolygon = async (page: Page) => {
  const polygonButton = page.getByRole('button', { name: 'Polygon', exact: true });
  await expect(polygonButton).toBeEnabled();
  await polygonButton.click();

  await page.mouse.move(500, 300);
  await page.mouse.click(500, 300);
  await page.mouse.move(400, 300, { steps: 5 });
  await page.mouse.click(400, 300);
  await page.mouse.move(500, 500, { steps: 5 });
  await page.mouse.dblclick(500, 500);

  await polygonButton.click();
  await page.mouse.move(900, 700);

  await page.waitForTimeout(500);
  await resetCanvasDrawCount(page);
  expect(await getCanvasDrawCount(page)).toBe(0);

  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, -100);

  await expect.poll(() => getCanvasDrawCount(page)).toBeGreaterThan(0);
};

test('draw-polygon', async ({ page }) => {
  await setupCanvasSpy(page);
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawPolygon(page);
});
