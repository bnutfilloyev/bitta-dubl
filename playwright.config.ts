import { defineConfig } from '@playwright/test';
import { CHROME } from './tools/open-film.ts';

const ADDRESS = 'http://127.0.0.1:4173/';

export default defineConfig({
  testDir: 'tests/e2e',
  // the film needs the graphics card for itself, and some tests measure time
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: {
    baseURL: ADDRESS,
    viewport: { width: 1280, height: 720 },
    launchOptions: CHROME,
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: ADDRESS,
    timeout: 120_000,
  },
});
