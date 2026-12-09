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

const A = {
  x: 500,
  y: 300
};
const A_MOVED = {
  x: 500,
  y: 400
};
const B = {
  x: 700,
  y: 300
};

const clipAround = (p: { x: number; y: number }) => ({
  x: p.x - 20,
  y: p.y - 20,
  width: 40,
  height: 40
});

const snap = async (page: Page, p: { x: number; y: number }) => {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  return page.screenshot({ clip: clipAround(p) });
};

const drawEdit = async (page: Page) => {
  const emptyA = await snap(page, A);
  const emptyAMoved = await snap(page, A_MOVED);
  const emptyB = await snap(page, B);

  const pointButton = page.getByRole('button', {
    name: 'Point',
    exact: true
  });
  await expect(pointButton).toBeEnabled();
  await pointButton.click();

  await page.mouse.click(A.x, A.y);
  await page.mouse.click(B.x, B.y);

  await expect.poll(async () => (await snap(page, A)).equals(emptyA)).toBe(false);
  await expect.poll(async () => (await snap(page, B)).equals(emptyB)).toBe(false);
  const bWithPoint = await snap(page, B);

  const editButton = page.getByRole('button', {
    name: 'Edit',
    exact: true
  });
  await expect(editButton).toBeEnabled();
  await editButton.click();
  await expect(editButton).toHaveAttribute('aria-pressed', 'true');

  await page.mouse.move(A.x - 15, A.y, { steps: 5 });
  await page.mouse.move(A.x, A.y, { steps: 5 });
  await page.waitForTimeout(500);

  await page.mouse.click(A.x, A.y);
  await page.waitForTimeout(200);

  await page.mouse.move(A.x, A.y, { steps: 3 });
  await page.mouse.down();
  await page.mouse.move(A.x, A.y + 20, { steps: 5 });
  await page.mouse.move(A_MOVED.x, A_MOVED.y, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);

  await expect.poll(async () => (await snap(page, A)).equals(emptyA)).toBe(true);
  await expect.poll(async () => (await snap(page, A_MOVED)).equals(emptyAMoved)).toBe(false);

  expect((await snap(page, B)).equals(bWithPoint)).toBe(true);
};

test('draw-edit', async ({ page }) => {
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Draw' }).click();
  await drawEdit(page);
});
