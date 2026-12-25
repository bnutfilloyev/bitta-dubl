import {
  chromium,
  type Browser,
  type BrowserContextOptions,
  type LaunchOptions,
  type Page,
} from '@playwright/test';

const ADDRESS = process.env.FILM_URL ?? 'http://127.0.0.1:5173/';
const LOADING_TIMEOUT_MS = 60_000;
/** The lamps come up, the colours follow and the entry screen fades away. */
const SETTLING_MS = 2000;

export const DESKTOP = { viewport: { width: 1280, height: 720 } };

/** The installed Chrome. Without these flags it draws in software when it has no window. */
export const CHROME: LaunchOptions = {
  channel: 'chrome',
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
  ],
};

export const launchChrome = () => chromium.launch(CHROME);

/** Opens the film from the dev server, or from FILM_URL, and goes past the entry screen. */
export async function openFilm(chrome: Browser, screen: BrowserContextOptions) {
  const page = await chrome.newPage(screen);
  page.setDefaultTimeout(LOADING_TIMEOUT_MS);
  page.on('pageerror', (error) => console.error(error));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) console.error(message.text());
  });
  // the full quality, whatever this computer would get by itself
  await page.goto(new URL('?q=high', ADDRESS).href);
  await page.waitForFunction(() => window.__film);
  await page.evaluate(() => window.__film!.page.enter(false));
  return page;
}

/** Stands still at a place inside a scene, 0..1. */
export async function showMoment(page: Page, scene: string, place: number) {
  await page.evaluate(({ scene, place }) => window.__film!.seek(scene, place), { scene, place });
  await page.waitForFunction((scene) => window.__film!.isReady(scene), scene);
  await page.waitForTimeout(SETTLING_MS);
}
