import { expect } from '@playwright/test';
import { test } from './film';

test('the picture never turns black while the window changes its size', async ({ page, film }) => {
  await film.open();
  await film.enter();
  await film.seek('cinema', 0.3);
  const brightness = await page.evaluateHandle(() => {
    const { engine } = window.__film!;
    const { canvas } = engine;
    const sample = document.createElement('canvas');
    [sample.width, sample.height] = [32, 18];
    const context = sample.getContext('2d', { willReadFrequently: true })!;
    const readings: number[] = [];
    let [width, height] = [canvas.width, canvas.height];
    const tick = engine.tick.bind(engine);
    engine.tick = (now) => {
      // a canvas that got its new size before this picture has been empty on screen
      const wasEmpty = canvas.width !== width || canvas.height !== height;
      tick(now);
      [width, height] = [canvas.width, canvas.height];
      context.drawImage(canvas, 0, 0, sample.width, sample.height);
      const { data } = context.getImageData(0, 0, sample.width, sample.height);
      readings.push(wasEmpty ? 0 : data.reduce((sum, value) => sum + value) / data.length);
    };
    return readings;
  });

  const nextPictures = async () => {
    const drawn = await brightness.evaluate((readings) => readings.length);
    await expect
      .poll(() => brightness.evaluate((readings) => readings.length))
      .toBeGreaterThan(drawn + 10);
  };
  await nextPictures();
  const [before] = await brightness.jsonValue();
  for (const [width, height] of [
    [1100, 700],
    [900, 720],
    [1280, 720],
    [1280, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await nextPictures();
  }

  expect(Math.min(...(await brightness.jsonValue()))).toBeGreaterThan(before / 2);
  const misfit = await page.evaluate(() => {
    const { canvas, quality } = window.__film!.engine;
    return Math.max(
      Math.abs(canvas.width - innerWidth * quality.pixelRatio),
      Math.abs(canvas.height - innerHeight * quality.pixelRatio),
    );
  });
  expect(misfit).toBeLessThan(2);
});

test('the film stays at its place when the window changes its size', async ({ page, film }) => {
  await film.open();
  await film.enter();
  await film.seek('studio', 0.4);
  const place = await film.position();
  await page.setViewportSize({ width: 700, height: 900 });
  await expect.poll(() => page.evaluate(() => scrollY / innerHeight)).toBeCloseTo(place, 2);
  expect(await film.position()).toBeCloseTo(place, 2);
});
