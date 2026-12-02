/* eslint-disable no-underscore-dangle */
import {
  Locator,
  Page
} from '@playwright/test';

export const switchLanguage = async (page: any, language: string) => {
  const isAlreadySet = await page.locator('#root').getByText(language).isVisible();
  if (isAlreadySet) {
    return;
  }
  await page.locator('.fa-language').click();
  await page.locator('.language-select').click();
  await page
    .locator('.ant-select-item-option-content')
    .getByText(language, { exact: true })
    .click();
  await page.locator('.fa-language').click();
};

export const closeWelcomeScreen = async (page: Page) => {
  await page.waitForLoadState('networkidle');
  const closeButton = page.getByRole('dialog').getByRole('button', { name: 'Close' });
  try {
    await closeButton.waitFor({
      state: 'visible',
      timeout: 5000
    });
    await closeButton.click();
  } catch {
    // Modal did not appear, nothing to close
  }
};

export async function highlight(locator: Locator) {
  await locator.evaluate((el) => {
    el.style.outline = '3px solid yellow';
    el.style.backgroundColor = 'yellow';
    setTimeout(() => {
      el.style.outline = '';
      el.style.backgroundColor = '';
    }, 800);
  });
}

export const setupCanvasSpy = async (page: Page) => {
  await page.addInitScript(() => {
    const w = window as any;
    w.__canvasDraw = {
      stroke: 0,
      fill: 0,
      image: 0,
      texts: [] as string[]
    };
    const proto = CanvasRenderingContext2D.prototype as any;

    for (const m of ['stroke', 'fill']) {
      const orig = proto[m];
      proto[m] = function (...args: any[]) {
        w.__canvasDraw[m]++;
        return orig.apply(this, args);
      };
    }

    const origDrawImage = proto.drawImage;
    proto.drawImage = function (img: any, ...rest: any[]) {
      if (img instanceof HTMLCanvasElement && !img.isConnected) {
        w.__canvasDraw.image++;
      }
      return origDrawImage.call(this, img, ...rest);
    };

    for (const m of ['fillText', 'strokeText']) {
      const orig = proto[m];
      proto[m] = function (text: string, ...rest: any[]) {
        w.__canvasDraw.texts.push(String(text));
        return orig.call(this, text, ...rest);
      };
    }
  });
};

export const getCanvasDrawCount = (page: Page) =>
  page.evaluate(() => {
    const d = (window as any).__canvasDraw ?? {
      stroke: 0,
      fill: 0,
      image: 0
    };
    return d.stroke + d.fill + d.image;
  });

export const getDrawnTexts = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as any).__canvasDraw?.texts ?? []);

export const resetCanvasDrawCount = (page: Page) =>
  page.evaluate(() => {
    (window as any).__canvasDraw = {
      stroke: 0,
      fill: 0,
      image: 0,
      texts: []
    };
  });
