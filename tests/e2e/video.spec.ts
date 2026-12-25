import { expect } from '@playwright/test';
import { QUIET_MS, test } from './film';

test.describe('over the film', () => {
  test.beforeEach(async ({ page, film }) => {
    await film.open();
    await film.enter();
    await film.seek('studio', 0.5);
    await film.playButton.click();
    await page.getByRole('button', { name: '«Prometey»' }).click();
  });

  test('a video stops the film, and Escape gives it back', async ({ page, film }) => {
    await expect(page.getByRole('dialog', { name: '«Prometey»' })).toBeVisible();
    await expect(film.video.locator('iframe')).toHaveAttribute('src', /\/embed\/j7r_Snq9WW4\?/);
    await expect(film.video.getByRole('link')).toHaveAttribute('href', /v=j7r_Snq9WW4$/);
    const position = await film.position();
    await page.waitForTimeout(QUIET_MS);
    expect(await film.position()).toBe(position);

    await page.keyboard.press('Escape');
    await expect(film.video).toBeHidden();
    await expect(film.video.locator('iframe')).toHaveCount(0);
    await expect(film.pauseButton).toBeVisible();
    await expect.poll(() => film.position()).toBeGreaterThan(position);
  });

  test('the keys belong to the video', async ({ page, film }) => {
    const command = film.video.frameLocator('iframe').locator('p');
    await expect(command).toHaveText('no command');
    const [place, chapter] = [await page.evaluate(() => scrollY), await film.chapter()];

    await page.keyboard.press('Space');
    await expect(command).toHaveText('pauseVideo');
    await page.keyboard.press('Space');
    await expect(command).toHaveText('playVideo');
    for (const key of ['ArrowRight', 'ArrowDown', 'PageDown', 'End'])
      await page.keyboard.press(key);

    expect(await page.evaluate(() => scrollY)).toBe(place);
    expect(await film.chapter()).toBe(chapter);
    await expect(film.playButton).toHaveCount(1);
  });

  test('the way back closes the video, not the film', async ({ page, film }) => {
    await expect(film.video).toBeVisible();
    await page.goBack();
    await expect(film.video).toBeHidden();
    await expect.poll(() => film.chapter()).toBe(1);
  });

  test('after a video the space bar belongs to the film', async ({ page, film }) => {
    await expect(film.video).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(film.video).toBeHidden();
    await page.keyboard.press('Space');
    await expect(film.pauseButton).toBeVisible();
    await expect(film.video).toBeHidden();
  });

  test('a click beside the video closes it', async ({ page, film }) => {
    await expect(film.video).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(film.video).toBeHidden();
  });
});

test('the end titles open videos too', async ({ page, film }) => {
  await film.open();
  await film.enter();
  await page.getByRole('button', { name: 'Titrlar' }).click();
  await page.getByRole('button', { name: 'Sevgi sharbati treyler' }).click();
  await expect(film.video.locator('iframe')).toHaveAttribute('src', /\/embed\/gep-ilj8yFY\?/);
  await film.video.getByRole('button', { name: 'Yopish' }).click();
  await expect(film.video).toBeHidden();
  await expect(film.endTitles).toHaveJSProperty('inert', false);
});
