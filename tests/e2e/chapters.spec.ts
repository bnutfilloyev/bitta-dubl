import { expect } from '@playwright/test';
import { test } from './film';

test.beforeEach(async ({ film }) => {
  await film.open();
  await film.enter();
});

test('the arrow keys go from chapter to chapter', async ({ page, film }) => {
  for (const chapter of [1, 2, 3]) {
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => film.chapter()).toBe(chapter);
  }
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => film.chapter()).toBe(2);
});

test('a held arrow key is one step', async ({ page, film }) => {
  for (let i = 0; i < 40; i++) {
    await page.keyboard.down('ArrowRight');
    // as fast as a keyboard repeats a key
    await page.waitForTimeout(50);
  }
  await page.keyboard.up('ArrowRight');
  await expect.poll(() => film.chapter()).toBe(1);
  await expect(film.playButton).toBeVisible();
});

test('a click on the film strip cuts to that chapter', async ({ page, film }) => {
  await page.getByRole('button', { name: '2014, Yoʻqotilgan vaqt' }).click();
  await expect.poll(() => film.chapter()).toBe(3);
  await expect(page.locator('#slate')).toHaveText('4-sahna Yoʻqotilgan vaqt');
  await film.waitForSet('clockwork');
});

test('the end titles come after the last chapter and lead back to the start', async ({
  page,
  film,
}) => {
  await film.seek('finale', 0.5);
  await expect(film.endTitles).toHaveJSProperty('inert', true);
  await expect.poll(() => film.chapter()).toBe(12);

  await page.keyboard.press('ArrowRight');
  await expect(
    film.endTitles.getByRole('heading', { name: 'Sarvar Karimov' }).first(),
  ).toBeInViewport();
  await expect(film.endTitles).toHaveJSProperty('inert', false);
  const [place, end] = await page.evaluate(() => {
    const { page, engine } = window.__film!;
    return [page.place, engine.length];
  });
  expect(place).toBeCloseTo(end + 1, 1);

  await page.keyboard.press('ArrowLeft');
  await expect(film.endTitles).toHaveJSProperty('inert', true);
  expect(await film.chapter()).toBe(12);
  await page.keyboard.press('ArrowRight');
  await expect(film.endTitles).toHaveJSProperty('inert', false);

  await page.getByRole('button', { name: 'Boshidan koʻrish' }).click();
  await expect.poll(() => film.chapter()).toBe(0);
  await expect(film.endTitles).toHaveJSProperty('inert', true);
  await expect(film.pauseButton).toBeVisible();
  expect(await film.position()).toBeLessThan(0.5);
});
