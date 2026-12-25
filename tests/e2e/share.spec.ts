import { expect } from '@playwright/test';
import { test } from './film';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'share');
  });
});

test('sharing copies the address without its parameters', async ({ page, context, film }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?q=low');
  await film.waitForEntryScreen();
  await film.enter();
  await page.getByRole('button', { name: 'Titrlar' }).click();
  await page.getByRole('button', { name: 'Doʻstga yuborish' }).click();
  await expect(page.getByRole('button', { name: 'Havola nusxalandi' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    new URL('/', page.url()).href,
  );
});
