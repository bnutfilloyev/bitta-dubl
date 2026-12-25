import { expect, test as base, type BrowserContext, type Page } from '@playwright/test';

export const PHONE = {
  viewport: { width: 390, height: 664 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

export const SCREENS = [
  ['computer', {}],
  ['phone', PHONE],
] as const;

/** Longer than the film waits for a visitor before it goes on by itself. */
export const QUIET_MS = 7000;

/** Stands in for the player of YouTube and shows the last command that it was given. */
const PLAYER = `
  <p>no command</p>
  <script>
    addEventListener('message', ({ data }) => {
      document.querySelector('p').textContent = JSON.parse(data).func;
    });
  </script>`;

/** The film as a visitor sees it, and a way to jump through it. */
class Film {
  readonly entryScreen;
  readonly playButton;
  readonly pauseButton;
  readonly endTitles;
  readonly video;

  constructor(readonly page: Page) {
    this.entryScreen = page.locator('#leader');
    this.playButton = page.getByRole('button', { name: 'Film oʻzi yursin' });
    this.pauseButton = page.getByRole('button', { name: 'Toʻxtatish' });
    this.endTitles = page.locator('#credits');
    this.video = page.locator('#video');
  }

  /** Opens the site and waits for the entry screen. */
  async open() {
    await this.page.goto('/');
    await this.waitForEntryScreen();
  }

  async waitForEntryScreen() {
    await expect(this.entryScreen).toHaveClass('open', { timeout: 60_000 });
    await this.page.waitForFunction(() => window.__film);
  }

  async enter() {
    await this.page.getByRole('button', { name: 'Ovozsiz boshlash' }).click();
    await expect(this.entryScreen).toHaveCount(0);
  }

  /** Stands still at a place inside a scene, 0..1, with its set on screen. */
  async seek(id: string, t: number) {
    await this.page.evaluate(([id, t]) => window.__film!.seek(id, t), [id, t] as const);
    await this.waitForSet(id);
  }

  async waitForSet(id: string) {
    await this.page.waitForFunction((id) => window.__film!.isReady(id), id, { timeout: 60_000 });
  }

  position() {
    return this.page.evaluate(() => window.__film!.engine.position);
  }

  quality() {
    return this.page.evaluate(() => window.__film!.engine.quality);
  }

  /** Index of the chapter that the film strip shows as the current one. */
  chapter() {
    return this.page
      .locator('#strip button')
      .evaluateAll((frames) => frames.findIndex((frame) => frame.classList.contains('now')));
  }
}

/** Answers for YouTube and returns a list of all other requests that would leave this computer. */
async function stayOffline(context: BrowserContext) {
  const strangers: string[] = [];
  await context.route(
    ({ hostname }) => hostname !== '127.0.0.1',
    (route) => {
      const address = route.request().url();
      switch (new URL(address).hostname) {
        case 'www.youtube-nocookie.com':
          return route.fulfill({ contentType: 'text/html', body: PLAYER });
        case 'i.ytimg.com':
          return route.fulfill({
            path: 'public/stills/cinema.jpg',
            headers: { 'access-control-allow-origin': '*' },
          });
        default:
          strangers.push(address);
          return route.abort();
      }
    },
  );
  return strangers;
}

/** Every test that uses `film` also fails when the page reports an error or misses a file. */
export const test = base.extend<{ film: Film }>({
  context: async ({ context }, use) => {
    const strangers = await stayOffline(context);
    await use(context);
    expect(strangers).toEqual([]);
  },
  film: async ({ page }, use) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    await use(new Film(page));
    expect(problems).toEqual([]);
  },
});
