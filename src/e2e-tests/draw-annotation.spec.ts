import {
  test,
  expect,
  type Page
} from '@playwright/test';

import {
  closeWelcomeScreen,
  highlight,
  switchLanguage,
  setupCanvasSpy,
  getDrawnTexts
} from './helpers';

test.use({ storageState: './src/e2e-tests/.auth/admin.json' });

const startAnnotation = async (page: Page) => {
  const annotationButton = page.getByRole('button', {
    name: 'Anmerkung',
    exact: true
  });

  await expect(annotationButton).toBeVisible();
  await annotationButton.click();

  await page.mouse.click(500, 300, { delay: 500 });

  const dialog = page.getByRole('dialog').filter({ hasText: 'Text eingeben' });
  await expect(dialog).toBeVisible();
  await highlight(dialog);

  const okButton = dialog.getByRole('button', {
    name: 'Ok',
    exact: true
  });

  const cancelButton = dialog.getByRole('button', {
    name: 'Abbrechen',
    exact: true
  });

  await expect(okButton).toBeVisible();
  await expect(cancelButton).toBeVisible();
  await highlight(okButton);
  await highlight(cancelButton);

  await dialog.getByRole('textbox').fill('test');
  return {
    dialog,
    okButton,
    cancelButton
  };
};

test('draw-annotation', async ({ page }) => {
  await setupCanvasSpy(page);
  await page.goto(
    process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`
  );
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'DE');
  await page.getByRole('button', { name: 'Zeichnen' }).click();

  const first = await startAnnotation(page);
  await first.okButton.click();
  await expect(first.dialog).not.toBeVisible();
  await expect.poll(() => getDrawnTexts(page)).toContain('test');

  await page.reload();
  await closeWelcomeScreen(page);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Zeichnen' }).click();

  const second = await startAnnotation(page);
  await second.cancelButton.click();
  await expect(second.dialog).not.toBeVisible();
  expect(await getDrawnTexts(page)).not.toContain('test');
});
