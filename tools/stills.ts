/**
 * Takes the pictures that stand in for the film: public/stills/<scene>.jpg for a browser without
 * WebGL and public/og.jpg for link previews. Start the film first, with `npm run dev`.
 */
import path from 'node:path';
import type { Browser } from '@playwright/test';
import sharp from 'sharp';
import { DESKTOP, launchChrome, openFilm, showMoment } from './open-film.ts';

const PUBLIC = path.resolve(import.meta.dirname, '../public');

/** Where a scene looks best, 0..1. The others are taken in the middle. */
const BEST_PLACE = new Map([
  ['cinema', 0.9],
  ['magic-cap', 0.62],
  ['giant', 0.75],
  ['screen-wall', 0.45],
  ['little-house', 0.6],
  ['finale', 0.43],
]);
const bestPlaceOf = (scene: string) => BEST_PLACE.get(scene) ?? 0.5;

const PREVIEW_SCENE = 'magic-cap';
const PREVIEW_SIZE = { width: 1200, height: 630 };
const PREVIEW_TITLE = `
  <style>
    #preview-title {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      gap: 12px;
      padding-bottom: 30px;
      color: #f4eee3;
      background:
        linear-gradient(270deg, rgb(4 4 5 / 80%), transparent 34%),
        linear-gradient(0deg, rgb(4 4 5 / 94%), rgb(4 4 5 / 72%) 24%, transparent 52%);
    }
    #preview-title p {
      margin: 0;
      font: 600 40px/1.1 'Onest Variable';
    }
    #preview-title h1 {
      margin: 0;
      font: 850 124px/0.86 'Sofia Sans Extra Condensed Variable';
      letter-spacing: -0.01em;
    }
  </style>
  <div id="preview-title">
    <p>Rejissyorga sovgʻa: 3D film</p>
    <h1>Sarvar Karimov</h1>
  </div>
`;

/** Captions and buttons do not belong in a picture. */
const HIDE_PAGE = `
  body > :not(#film, #preview-title) {
    opacity: 0 !important;
    transition: none !important;
  }
`;

async function takeStills(chrome: Browser) {
  const page = await openFilm(chrome, DESKTOP);
  // the covers on the wall of screens belong to their videos, so they stay out of the pictures
  await page.route('https://i.ytimg.com/**', (route) => route.abort());
  await page.addStyleTag({ content: HIDE_PAGE });
  const scenes = await page.evaluate(() => window.__film!.engine.slots.map(({ def }) => def.id));
  for (const scene of [...scenes, 'finale']) {
    await showMoment(page, scene, bestPlaceOf(scene));
    await sharp(await page.screenshot())
      .resize(960)
      .jpeg({ quality: 76, mozjpeg: true })
      .toFile(path.join(PUBLIC, 'stills', `${scene}.jpg`));
  }
  await page.close();
}

async function takeLinkPreview(chrome: Browser) {
  const page = await openFilm(chrome, { viewport: PREVIEW_SIZE, deviceScaleFactor: 2 });
  await page.addStyleTag({ content: HIDE_PAGE });
  await page.evaluate(
    (title) => document.body.insertAdjacentHTML('beforeend', title),
    PREVIEW_TITLE,
  );
  await showMoment(page, PREVIEW_SCENE, bestPlaceOf(PREVIEW_SCENE));
  await sharp(await page.screenshot())
    .resize(PREVIEW_SIZE)
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(PUBLIC, 'og.jpg'));
  await page.close();
}

const chrome = await launchChrome();
await takeStills(chrome);
await takeLinkPreview(chrome);
await chrome.close();
