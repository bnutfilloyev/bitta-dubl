import { expect } from '@playwright/test';
import { test } from './film';

const SCRIPT = /assets\/index-.*\.js$/;
const LATE = /\blate\b/;

test('the note about slow loading counts only the seconds on screen', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Object.defineProperty(document, 'hidden', { value: true, writable: true });
  });
  await page.route(SCRIPT, () => {
    // never answered
  });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#leader').waitFor({ state: 'attached' });
  const root = page.locator('html');

  await page.clock.runFor(120_000);
  await expect(root).not.toHaveClass(LATE);
  await page.evaluate(() => Object.assign(document, { hidden: false }));
  await page.clock.runFor(28_000);
  await expect(root).not.toHaveClass(LATE);
  await page.clock.runFor(4000);
  await expect(root).toHaveClass(LATE);
});

test('the note comes at once when the script is lost', async ({ page }) => {
  await page.route(SCRIPT, (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(LATE);
});

test('the loss of a script from another host shows no note', async ({ page }) => {
  await page.route(SCRIPT, () => {
    // never answered
  });
  await page.route('https://counter.example/**', (route) => route.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('#leader').waitFor({ state: 'attached' });
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://counter.example/counter.js';
        script.onerror = resolve;
        document.head.append(script);
      }),
  );
  await expect(page.locator('html')).not.toHaveClass(LATE);
});

test('a normal start shows no note', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#leader')).toHaveClass('open', { timeout: 60_000 });
  await expect(page.locator('html')).not.toHaveClass(LATE);
});
