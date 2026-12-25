import { expect } from '@playwright/test';
import { CHAPTERS } from '../../src/content/chapters';
import { test } from './film';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
});

test('without WebGL the story is a page to read', async ({ page, film }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bitta dubl');
  await expect(film.entryScreen).toHaveCount(0);
  await expect(film.playButton).toHaveCount(0);
  for (const { id, name, captions } of CHAPTERS) {
    const chapter = page.getByRole('region', { name });
    await expect(chapter.locator('.caption')).toHaveCount(captions.length);
    await expect(chapter.locator('.caption').first()).toBeVisible();
    await chapter.scrollIntoViewIfNeeded();
    await expect(page.locator(`#${id} img`)).toHaveJSProperty('naturalWidth', 960);
  }
});

test('without WebGL the end titles are a click away', async ({ page, film }) => {
  await page.getByRole('button', { name: 'Titrlar' }).click();
  await expect(
    film.endTitles.getByRole('heading', { name: 'Sarvar Karimov' }).first(),
  ).toBeInViewport();
  await page.getByRole('button', { name: 'Boshidan koʻrish' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('without WebGL the videos open, but no button waits for a scene', async ({ page, film }) => {
  await page.getByRole('button', { name: '«Prometey»' }).click();
  await expect(page.getByRole('dialog', { name: '«Prometey»' })).toBeVisible();
  await film.video.getByRole('button', { name: 'Yopish' }).click();
  await expect(film.video).toBeHidden();
  await expect(page.locator('#magic-cap').getByRole('button')).toHaveText(['Filmni koʻrish']);
});
