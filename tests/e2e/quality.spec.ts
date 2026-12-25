import { expect } from '@playwright/test';
import { PHONE, test } from './film';

// tests/unit/quality.test.ts knows many devices, this checks what a real browser tells the page
test.describe('a phone', () => {
  test.use(PHONE);

  for (const [memory, tier] of [
    [8, 'high'],
    [2, 'low'],
  ] as const) {
    test(`with ${memory} GB of memory starts with ${tier} quality`, async ({ page, film }) => {
      await page.addInitScript((memory) => {
        Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => memory });
      }, memory);
      await film.open();
      expect((await film.quality()).tier).toBe(tier);
    });
  }
});
