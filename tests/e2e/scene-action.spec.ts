import { expect } from '@playwright/test';
import { QUIET_MS, test } from './film';

test('the button in a card starts the action of its scene', async ({ page, film }) => {
  await film.open();
  await film.enter();
  await film.seek('magic-cap', 0.4);
  const calls = await page.evaluateHandle(() => {
    const calls: string[] = [];
    const slot = window.__film!.engine.slots.find(({ def }) => def.id === 'magic-cap')!;
    slot.runtime!.action = () => calls.push('action');
    return calls;
  });
  await film.playButton.click();
  await page.getByRole('button', { name: 'Qalpoqchani kiyib koʻrish' }).click();
  expect(await calls.jsonValue()).toEqual(['action']);

  // the film leaves more time to watch than after other clicks
  await page.waitForTimeout(QUIET_MS);
  await expect(film.playButton).toBeVisible();
  await expect(film.pauseButton).toBeVisible();
});
