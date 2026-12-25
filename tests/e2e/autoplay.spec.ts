import { expect } from '@playwright/test';
import { QUIET_MS, test } from './film';

test.beforeEach(async ({ film }) => {
  await film.open();
  await film.enter();
});

test('the film plays by itself', async ({ film }) => {
  await expect(film.pauseButton).toBeVisible();
  await expect.poll(() => film.position()).toBeGreaterThan(0.1);
});

test('the button pauses for good and the space bar plays on', async ({ page, film }) => {
  await film.pauseButton.click();
  await page.waitForTimeout(QUIET_MS);
  await expect(film.playButton).toBeVisible();

  await page.keyboard.press('Space');
  await expect(film.pauseButton).toBeVisible();
});

test('a held space bar switches once', async ({ page, film }) => {
  await film.pauseButton.waitFor();
  for (let i = 0; i < 12; i++) await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(film.playButton).toBeVisible();
});

test('scrolling takes the film over, a quiet moment gives it back', async ({ page, film }) => {
  await film.pauseButton.waitFor();
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, 200);
  await expect(film.playButton).toBeVisible();
  await expect(film.pauseButton).toBeVisible();
});

test('a scroll key takes the film over while a button has the focus', async ({ page, film }) => {
  await film.pauseButton.focus();
  await page.keyboard.press('ArrowDown');
  await expect(film.playButton).toBeVisible();
});

test('the film waits while the keyboard is on a card', async ({ page, film }) => {
  await film.seek('studio', 0.5);
  await film.playButton.click();
  const button = page.getByRole('button', { name: '«Prometey»' });
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused({ timeout: 100 });
  }).toPass();

  await expect(film.playButton).toBeVisible();
  // the wait after Tab is longer than after other keys
  await page.waitForTimeout(QUIET_MS + 5000);
  await expect(button).toBeFocused();
  await expect(film.playButton).toBeVisible();
});
