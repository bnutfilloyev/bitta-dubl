/** Takes a picture of the running film, so start `npm run dev` first. */
import { parseArgs } from 'node:util';
import { DESKTOP, launchChrome, openFilm, showMoment } from './open-film.ts';

const USAGE = 'usage: npm run screenshot -- <scene> <place 0..1> <file.jpg|file.png> [--phone]';

const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};

function readArguments() {
  try {
    const { positionals, values } = parseArgs({
      allowPositionals: true,
      options: { phone: { type: 'boolean' } },
    });
    const [scene, place, file] = positionals;
    const isPlace = Number(place) >= 0 && Number(place) <= 1;
    if (positionals.length === 3 && isPlace && /\.(jpg|png)$/.test(file)) {
      return { scene, place: Number(place), file, screen: values.phone ? PHONE : DESKTOP };
    }
  } catch (error) {
    // an option that does not exist
    if (error instanceof Error) console.error(error.message);
  }
  console.error(USAGE);
  process.exit(1);
}

const { scene, place, file, screen } = readArguments();
const chrome = await launchChrome();
const page = await openFilm(chrome, screen);
await showMoment(page, scene, place);
await page.screenshot({ path: file });
await chrome.close();
