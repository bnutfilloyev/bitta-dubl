import { expect } from '@playwright/test';
import { SCREENS, test } from './film';

for (const [screen, options] of SCREENS) {
  test.describe(`on a ${screen}`, () => {
    test.use(options);

    test('every set loads', async ({ page, film }) => {
      await film.open();
      await film.enter();
      const ids = await page.evaluate(() => window.__film!.engine.slots.map(({ def }) => def.id));
      expect(ids.length).toBeGreaterThan(0);
      for (const id of [...ids, 'finale']) {
        await film.seek(id, 0.5);
        await expect(page.locator('body')).not.toHaveClass(/waiting/);
      }
    });
  });
}
