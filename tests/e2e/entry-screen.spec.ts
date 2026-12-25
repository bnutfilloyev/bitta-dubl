import { expect } from '@playwright/test';
import { QUIET_MS, SCREENS, test } from './film';

test('keys pressed during the countdown do nothing', async ({ page, film }) => {
  await page.goto('/');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await film.waitForEntryScreen();

  expect(await film.position()).toBe(0);
  await expect(film.pauseButton).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ovoz bilan boshlash' })).toBeFocused();
});

test('Tab stays on the buttons of the entry screen', async ({ page, film }) => {
  await film.open();
  const buttons = await film.entryScreen.getByRole('button').allTextContents();
  const visited = new Set<string>();
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() =>
      document.activeElement === document.body ? null : document.activeElement?.textContent,
    );
    // on its way round the focus also passes the browser itself
    if (focused) visited.add(focused);
  }

  expect([...visited].sort()).toEqual(buttons.sort());
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the focus ring appears with the first key', async ({ page, film }) => {
  await film.open();
  const focused = page.locator(':focus');

  await expect(focused).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Tab');
  await expect(focused).toHaveCSS('outline-style', 'solid');
});

test('the entry screen fades away', async ({ page, film }) => {
  await film.open();
  await page.getByRole('button', { name: 'Ovozsiz boshlash' }).click();

  await expect(film.entryScreen).toBeVisible();
  await expect(film.entryScreen).toBeHidden();
  await expect(film.entryScreen).toHaveCount(0);
});

for (const [screen, options] of SCREENS) {
  test.describe(`with reduced motion on a ${screen}`, () => {
    test.use({ ...options, contextOptions: { reducedMotion: 'reduce' } });

    test('the film waits for the visitor and says so', async ({ page, film }) => {
      await film.open();
      await expect(page.getByText('Sahifani aylantirsangiz, film yuradi.')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Ovoz bilan boshlash' })).toBeFocused();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);

      await film.enter();
      await page.waitForTimeout(QUIET_MS);
      expect(await film.position()).toBe(0);
      await film.playButton.click();
      await expect.poll(() => film.position()).toBeGreaterThan(0.1);
    });
  });
}
