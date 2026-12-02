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

const drawCircle = async (page: Page) => {
  const circleButton = page.getByRole('button', { name: 'Circle', exact: true });
  await expect(circleButton).toBeEnabled();
  await circleButton.click();

  await page.mouse.click(500, 300, { delay: 500 });
  await page.mouse.click(500, 500, { delay: 500 });
  await page.mouse.move(0, 0);

  await page.waitForTimeout(500);
  const settled = await getCanvasDrawCount(page);

  await page.mouse.move(500, 400);
  await page.mouse.wheel(0, -100);

  await expect
    .poll(() => getCanvasDrawCount(page))
    .toBeGreaterThan(settled);
};

test('draw-circle', async ({ page }) => {
  await setupCanvasSpy(page); // once, before goto
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawCircle(page);
});
