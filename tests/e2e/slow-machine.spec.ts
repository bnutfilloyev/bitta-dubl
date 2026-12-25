import { expect, type Page } from '@playwright/test';
import { PHONE, test } from './film';

// These tests measure real time. Run them on a computer that has nothing else to do.

/** Time in which the film would have lowered its quality, had it wanted to. */
const LONG_ENOUGH = 20_000;
/** Time that the film needs to see that a machine is slow, or fast again. */
const PATIENCE = { timeout: 40_000 };

/** Milliseconds that a full-size picture takes on a slow graphics card. */
const SLOW_CARD_MS = 42;
const HEAVY_SET_MS = 3 * SLOW_CARD_MS;
/** Extra milliseconds for the test picture on a graphics card that is far too weak. */
const WEAK_CARD_MS = 75;
/** Longer than a picture takes at 60 per second, so the browser shows about 30. */
const CAPPED_INTERVAL_MS = 30;
const HITCH_MS = 230;
/** The pixel ratio after the first step down, and the last one that still looks sharp. */
const [REDUCED_RATIO, LEAST_RATIO] = [1.6, 1.28];

const FULL_PICTURE = { tier: 'high', pixelRatio: 2, msaa: 4 };

declare global {
  interface Window {
    /** milliseconds that every picture takes at least, given the share of all pixels */
    leastCost: (pixels: number) => number;
  }
}

test.use(PHONE);

/** A picture with fewer pixels costs less, as on a real graphics card. */
const slowDown = (page: Page, msAtFullSize: number) =>
  page.evaluate((ms) => (window.leastCost = (pixels) => pixels * ms), msAtFullSize);

test('a machine far too weak starts with a lighter film', async ({ page, film }) => {
  await page.addInitScript((delay) => {
    const { prototype } = WebGL2RenderingContext;
    const readPixels = Reflect.get(prototype, 'readPixels') as (...args: unknown[]) => void;
    prototype.readPixels = function (...args: unknown[]) {
      const end = performance.now() + delay;
      while (performance.now() < end);
      readPixels.apply(this, args);
    };
  }, WEAK_CARD_MS);
  await film.open();
  const { tier, textureSuffix, pixelRatio } = await film.quality();
  expect(tier).not.toBe('high');
  expect(textureSuffix).toBe('_m');
  expect(pixelRatio).toBeLessThan(2);
});

test.describe('during the film', () => {
  test.beforeEach(async ({ page, film }) => {
    await film.open();
    await film.enter();
    await film.seek('studio', 0.3);
    await page.evaluate(() => {
      window.leastCost = () => 0;
      const { engine } = window.__film!;
      const tick = engine.tick.bind(engine);
      engine.tick = (now) => {
        const pixels = (engine.quality.pixelRatio / 2) ** 2;
        const end = performance.now() + window.leastCost(pixels);
        tick(now);
        while (performance.now() < end);
      };
    });
  });

  test('a browser that caps the rate keeps the full picture', async ({ page, film }) => {
    await page.evaluate((interval) => {
      const nextFrame = window.requestAnimationFrame.bind(window);
      let last = 0;
      window.requestAnimationFrame = (draw) => {
        const wait = (now: number) => {
          if (now - last < interval) return nextFrame(wait);
          last = now;
          draw(now);
          return 0;
        };
        return nextFrame(wait);
      };
    }, CAPPED_INTERVAL_MS);
    await page.waitForTimeout(LONG_ENOUGH);
    expect(await film.quality()).toMatchObject(FULL_PICTURE);
  });

  test('a few hitches keep the full picture', async ({ page, film }) => {
    await page.evaluate((hitch) => {
      const start = performance.now();
      let hitches = 0;
      window.leastCost = () => {
        // three slow pictures in the first second of every seven
        const inFirstSecond = (performance.now() - start) % 7000 < 1000;
        if (!inFirstSecond) hitches = 0;
        return inFirstSecond && hitches++ < 3 ? hitch : 0;
      };
    }, HITCH_MS);
    await page.waitForTimeout(LONG_ENOUGH);
    expect(await film.quality()).toMatchObject(FULL_PICTURE);
  });

  test('a slow graphics card gets fewer pixels, but not a blurred film', async ({ page, film }) => {
    await slowDown(page, SLOW_CARD_MS);
    await expect
      .poll(async () => (await film.quality()).pixelRatio, PATIENCE)
      .toBeLessThanOrEqual(REDUCED_RATIO);
    await page.waitForTimeout(LONG_ENOUGH / 2);
    const { pixelRatio, msaa } = await film.quality();
    expect(pixelRatio).toBeGreaterThanOrEqual(LEAST_RATIO);
    expect(msaa).toBe(4);
  });

  test('a heavier set later on does not bring the full picture back', async ({ page, film }) => {
    await slowDown(page, SLOW_CARD_MS);
    await expect.poll(async () => (await film.quality()).pixelRatio, PATIENCE).toBeLessThan(2);
    // the lighter picture has to prove first that it helps
    await page.waitForTimeout(LONG_ENOUGH / 2);
    await slowDown(page, HEAVY_SET_MS);
    await page.waitForTimeout(LONG_ENOUGH / 2);
    expect((await film.quality()).pixelRatio).toBeLessThan(2);
  });

  test('the sharp picture comes back after one bad moment', async ({ page, film }) => {
    await slowDown(page, SLOW_CARD_MS);
    await expect
      .poll(async () => (await film.quality()).pixelRatio, PATIENCE)
      .toBeCloseTo(REDUCED_RATIO, 2);
    await slowDown(page, 0);
    await expect.poll(() => film.quality(), PATIENCE).toMatchObject(FULL_PICTURE);
  });
});
