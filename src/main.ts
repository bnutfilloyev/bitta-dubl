import '@fontsource-variable/onest';
import '@fontsource-variable/sofia-sans-extra-condensed';
import '@fontsource/cormorant-sc/500.css';
import './ui/styles/index.css';
import { Engine } from './engine/engine';
import { afterCrash, detectQuality } from './engine/quality';
import { sleep } from './engine/sleep';
import { Finale } from './finale/finale';
import { SCENES } from './scenes';
import { Session } from './session';
import { exposeToTools } from './testing-handle';
import { mountPage, type Page } from './ui/page';
import { mountPlainPage } from './ui/plain-page';

/** A WebGL context reported lost so soon after the visitor came back was lost in the background. */
const BACKGROUND_LOSS_MS = 1500;

const session = new Session();

async function play() {
  history.scrollRestoration = 'manual';
  const canvas = document.querySelector<HTMLCanvasElement>('#film')!;
  const quality = afterCrash(detectQuality(), session.crashes);
  const engine = new Engine(canvas, quality, SCENES, (engine) => new Finale(engine));
  const page = mountPage(engine);
  engine.onOutdated = () => session.reloadForNewVersion(page.place);
  watchPicture(canvas, page);

  const start = session.resumeAt ?? 0;
  const first = engine.slotAt(start);
  const fonts = Promise.race([document.fonts.ready, sleep(4000)]);
  await Promise.all([fonts, engine.load(first.seat), engine.finale.loadRail()]);
  engine.seek(start);
  if (first.state === 'ready') engine.rehearse();
  page.openGate();

  if (session.resumeAt !== null) {
    page.enter();
    page.goTo(session.resumeAt);
  }
  session.arrive();
  setInterval(() => session.remember(page.place), 3000);
  setTimeout(() => session.forgetCrashes(), 60_000);
  exposeToTools(engine, page);
}

/** The graphics card can take the picture away at any time. The film then goes on in a new page. */
function watchPicture(canvas: HTMLCanvasElement, page: Page) {
  let returnedAt = -Infinity;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) returnedAt = performance.now();
  });
  canvas.addEventListener('webglcontextlost', () => {
    // phones do it to a page in the background: that is no crash
    const reopen = () => session.reopen(page.place);
    if (document.hidden) document.addEventListener('visibilitychange', reopen, { once: true });
    else if (performance.now() - returnedAt < BACKGROUND_LOSS_MS) reopen();
    else session.restart(page.place);
  });
}

function hasWebGL() {
  const context = document.createElement('canvas').getContext('webgl2');
  return Boolean(
    context?.getExtension('EXT_color_buffer_float') ??
    context?.getExtension('EXT_color_buffer_half_float'),
  );
}

if (!session.hasGivenUp && hasWebGL()) {
  play().catch((error: unknown) => {
    console.error(error);
    session.restart(0);
  });
} else {
  mountPlainPage();
}
