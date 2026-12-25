import { expect } from '@playwright/test';
import { PHONE, test } from './film';

test.use(PHONE);

test('a film that breaks off goes on at the same place, each time lighter', async ({
  page,
  film,
}) => {
  test.setTimeout(150_000);
  let requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const hasLoaded = (set: string) => requests.some((url) => url.endsWith(`/${set}/scene.glb`));
  await film.open();
  expect((await film.quality()).tier).toBe('high');

  for (const [tier, scene, chapter] of [
    ['mid', 'studio', 1],
    ['low', 'clockwork', 3],
  ] as const) {
    await film.seek(scene, 0.5);
    await breakOff();
    await expect(film.entryScreen).toHaveCount(0, { timeout: 60_000 });
    expect((await film.quality()).tier).toBe(tier);
    await expect.poll(() => film.chapter()).toBe(chapter);
  }
  // so far into the film nobody needs the first set
  expect(hasLoaded('clockwork')).toBe(true);
  expect(hasLoaded('cinema')).toBe(false);

  await film.seek('studio', 0.5);
  await breakOff();
  await expect(page.locator('html')).toHaveClass('no-gl');

  /**
   * The system closes the page, so the mark that the film was running stays behind. Before that
   * the film has to write its place down, which it does every few seconds.
   */
  async function breakOff() {
    const position = await film.position();
    await page.waitForFunction(
      (position) => Math.abs(Number(sessionStorage.getItem('film.position')) - position) < 0.1,
      position,
    );
    await page.evaluate(() => {
      Storage.prototype.removeItem = () => {};
    });
    requests = [];
    await page.reload();
  }
});

test('an ordinary reload changes nothing', async ({ page, film }) => {
  await film.open();
  await page.reload();
  await film.waitForEntryScreen();
  expect((await film.quality()).tier).toBe('high');
});

// without the `film` fixture, because this failure is reported in the console
test('a film that fails at its start leaves a page to read', async ({ page }) => {
  await page.addInitScript(() => {
    const refuse = () => {
      throw new Error('refused');
    };
    // without storage the crashes cannot be counted, so the page does not try again
    Object.defineProperty(window, 'sessionStorage', { get: refuse });
    WebGL2RenderingContext.prototype.readPixels = refuse;
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass('no-gl');
  await page.getByRole('button', { name: 'Titrlar' }).click();
  await page.getByRole('button', { name: 'Boshidan koʻrish' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});
