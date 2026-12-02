import {
  test,
  expect,
  Page
} from '@playwright/test';

import {
  closeWelcomeScreen,
  highlight,
  switchLanguage
} from './helpers';

const openLayerContextMenu = async (page: Page) => {
  const menuButton = page.getByLabel('layer-context-menu').first();
  const menu = page.getByLabel('layer-context', { exact: true }).first();

  for (let attempt = 0; attempt < 3; attempt++) {
    await menuButton.click();

    if (await menu.isVisible()) {
      return;
    }
  }

  throw new Error('Layer context menu did not stay open.');
};

const clickLayerContextMenuItem = async (page: Page, itemName: string) => {
  const menuButton = page.getByLabel('layer-context-menu').first();
  const menuItem = page.getByRole('menuitem', { name: itemName });

  for (let attempt = 0; attempt < 5; attempt++) {
    await menuButton.click();

    try {
      await menuItem.click({ timeout: 1000 });
      return;
    } catch {
      await page.keyboard.press('Escape');
    }
  }

  throw new Error(`Could not click layer context menu item: ${itemName}`);
};

export const layertree = async (page: any) => {
  const layertreeElement = page.getByLabel('layertree');
  await expect(layertreeElement).toBeVisible();

  const addWmsButton = page.getByRole('button', { name: /Add WMS/ });
  await expect(addWmsButton).toBeVisible();
  await addWmsButton.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await highlight(dialog);

  const addAllButton = page.getByLabel('add-all');
  await expect(addAllButton).toBeVisible();
  await highlight(addAllButton);
  await expect(addAllButton).toBeDisabled();

  const addSelectedButton = page.getByLabel('add-selected');
  await expect(addSelectedButton).toBeVisible();
  await highlight(addSelectedButton);
  await expect(addSelectedButton).toBeDisabled();

  await expect(page.locator('input[aria-label="Select all"]').last()).toBeVisible();
  await expect(page.locator('input[aria-label="input-search"]')).toBeVisible();

  const versionCombo = page.getByRole('combobox', { name: 'select-version' });
  await expect(versionCombo).toBeVisible();
  await highlight(versionCombo);

  const closeButton = page.getByRole('button', { name: 'Close' });
  await expect(closeButton).toBeVisible();
  await highlight(closeButton);

  await page.getByLabel('input-search').fill('https://sgx.geodatenzentrum.de/wms_topplus_open');
  await page.getByRole('button', {
    name: 'search',
    exact: true
  }).click();
  await page.getByRole('checkbox', { name: 'Select all' }).check();
  await addSelectedButton.click();

  const holder = page.getByLabel('holder').first();
  await expect(holder).toBeVisible();
  await highlight(holder);

  const caretDown = page.getByLabel('caret-down').first();
  await expect(caretDown).toBeVisible();
  await highlight(caretDown);

  const layerGroup = page.getByLabel('layer-group').filter({ hasText: 'External layers' });
  await expect(layerGroup).toBeVisible();
  await highlight(layerGroup);

  await caretDown.click();

  const layerName = page.getByLabel('layer-name').first();
  await expect(layerName).toBeVisible();
  await highlight(layerName);

  const transparencySlider = page.getByLabel('transparency-slider').first();
  await expect(transparencySlider).toBeVisible();
  await highlight(transparencySlider);

  const layerContextMenu = page.getByLabel('layer-context-menu').first();
  await expect(layerContextMenu).toBeVisible();
  await highlight(layerContextMenu);

  await openLayerContextMenu(page);

  const layerContext = page.getByLabel('layer-context', { exact: true }).first();
  await expect(layerContext).toBeVisible();
  await highlight(layerContext);

  await clickLayerContextMenuItem(page, 'Zoom to layer extent');
  await page.waitForLoadState('networkidle');

  await clickLayerContextMenuItem(page, 'Show legend');
  const legend = page.getByAltText('TopPlusOpen Light Grau legend');
  await expect(legend).toBeVisible();
  await highlight(legend);

  const layerNameElement = page.getByLabel('layer-name').filter({ hasText: 'TopPlusOpen Light Grau' });
  await expect(layerNameElement).toBeVisible();
  await highlight(layerNameElement);

  await page.waitForLoadState('networkidle');
  await clickLayerContextMenuItem(page, 'Remove layer');

  await expect(page.getByLabel('layer-name').filter({ hasText: 'TopPlusOpen Light Grau' })).toBeHidden();
};

test.use({
  storageState: './src/e2e-tests/.auth/admin.json'
});

test('layertree', async ({
  page
}) => {

  await page.goto(process.env.HOST!.includes('8080') ? '/' : `/client/?applicationId=${process.env.ID}`);
  await closeWelcomeScreen(page);

  await page.waitForLoadState('networkidle');
  await switchLanguage(page, 'EN');
  await page.getByRole('button', { name: 'Maps' }).click();
  await layertree(page);
});
