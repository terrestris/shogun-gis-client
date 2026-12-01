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

const CLICK = {
  x: 500,
  y: 300
};
const clip = {
  x: CLICK.x - 20,
  y: CLICK.y - 20,
  width: 40,
  height: 40
};

const snapshotArea = async (page: Page) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  return page.screenshot({ clip });
};

const drawDelete = async (page: Page) => {
  const pointButton = page.getByRole('button', {
    name: 'Point',
    exact: true
  });
  await expect(pointButton).toBeEnabled();
  await pointButton.click();

  const empty = await snapshotArea(page);

  await page.mouse.click(CLICK.x, CLICK.y);
  await expect
    .poll(async () => (await snapshotArea(page)).equals(empty))
    .toBe(false);

  const deleteAllButton = page.getByRole('button', {
    name: 'Delete all',
    exact: true
  });
  await expect(deleteAllButton).toBeEnabled();
  await deleteAllButton.click();

  const confirmButton = page.getByText('OK', { exact: true });
  await expect(confirmButton).toBeEnabled();
  await confirmButton.click();

  await expect
    .poll(async () => (await snapshotArea(page)).equals(empty))
    .toBe(true);
};

test('draw-delete', async ({ page }) => {
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawDelete(page);
});
