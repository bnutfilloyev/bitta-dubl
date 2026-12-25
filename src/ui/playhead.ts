import type { Engine } from '../engine/engine';
import { clamp, smoothstep } from '../engine/math';
import { sleep } from '../engine/sleep';

/** Screens of scrolling until the end titles are fully in. */
const TITLES_ENTRANCE = 0.8;
/** Progress of the end titles, 0..1, at which the page around the film makes way for them. */
const TITLES_TAKE_OVER = 0.35;
/** A jump over more screens than this is a cut. */
const CUT_FROM = 2.2;
/** The address bar of a phone changes the height of the window by less than this, in pixels. */
const ADDRESS_BAR = 180;
const FADE_OUT_MS = 260;
const LONGEST_BLACK_MS = 9000;
const CHECK_MS = 60;
/** How dark the last picture gets behind the end titles, 0..1. */
const TITLES_DARKNESS = { upright: 0.9, wide: 0.8 };

/** Ties the place on the film to the scroll position of the page. */
export class Playhead {
  /** in screens, exact where the browser rounds to pixels. The end titles roll after the film */
  place = 0;
  /** the picture is black and jumps to another place */
  isCutting = false;
  onScroll: () => void = () => {};
  onCutDone: () => void = () => {};

  private readonly story = document.getElementById('story')!;
  private readonly credits = document.getElementById('credits')!;
  /** Height of one screen. It stays the same until the window really changes. */
  private screen = innerHeight;
  private width = innerWidth;
  private latestCut = 0;

  constructor(private readonly engine: Engine) {
    this.fitStory();
    this.follow();
    addEventListener('scroll', () => this.readScroll(), { passive: true });
    addEventListener('resize', () => this.fitToWindow());
  }

  /** where the end titles begin to cover the whole screen */
  get titlesStart() {
    return this.engine.length + 1;
  }

  /** the place where the page cannot scroll any further */
  get end() {
    return (document.documentElement.scrollHeight - innerHeight) / this.screen;
  }

  /** Scrolls the page to a place. The camera follows softly. */
  moveTo(place: number) {
    this.place = place;
    scrollTo({ top: place * this.screen, behavior: 'instant' });
    this.follow();
  }

  /** The same for page and camera at once. */
  jumpTo(place: number) {
    this.moveTo(place);
    this.engine.seek(place);
  }

  /** Scrolls to a place near by and cuts to one that is far away. */
  travelTo(place: number) {
    if (this.isCutting || this.distanceTo(place) >= CUT_FROM) {
      void this.cutTo(place);
      return;
    }
    const { reducedMotion } = this.engine.quality;
    scrollTo({ top: place * this.screen, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  /** A moment of black hides the jump and the loading of the next set. */
  private async cutTo(place: number) {
    const cut = ++this.latestCut;
    this.isCutting = true;
    this.engine.fadeTo(1);
    await sleep(FADE_OUT_MS);
    if (cut !== this.latestCut) return;
    this.jumpTo(place);
    await this.arrivalAt(place);
    if (cut !== this.latestCut) return;
    this.isCutting = false;
    this.follow();
    this.onCutDone();
  }

  private async arrivalAt(place: number) {
    const deadline = performance.now() + LONGEST_BLACK_MS;
    do {
      // at least once, so that the scroll event of the jump does not count as the visitor's
      await sleep(CHECK_MS);
    } while (!this.isLoaded(place) && performance.now() < deadline);
  }

  private isLoaded(place: number) {
    if (place >= this.engine.finaleStart) return this.engine.finale.ready;
    const { state } = this.engine.slotAt(place);
    return state === 'ready' || state === 'failed';
  }

  /** From the page or from the camera, which may still be on its way. */
  private distanceTo(place: number) {
    const page = Math.min(this.place, this.titlesStart);
    return Math.max(Math.abs(place - page), Math.abs(place - this.engine.position));
  }

  private readScroll() {
    const onlyRounding = Math.abs(scrollY - this.place * this.screen) < 1;
    if (!onlyRounding) this.place = scrollY / this.screen;
    this.follow();
    this.onScroll();
  }

  /** Camera, end titles and darkness follow the page. */
  private follow() {
    const { engine } = this;
    const titles = clamp((this.place - engine.length) / TITLES_ENTRANCE);
    this.revealTitles(titles);
    if (this.isCutting) return;
    engine.target = clamp(this.place, 0, engine.length);
    engine.fadeTo(titles * TITLES_DARKNESS[innerWidth < innerHeight ? 'upright' : 'wide']);
  }

  private revealTitles(progress: number) {
    this.engine.titles = smoothstep(0, 1, progress);
    document.documentElement.style.setProperty('--titles', progress.toFixed(3));
    document.body.classList.toggle('titles', progress > TITLES_TAKE_OVER);
    // the keyboard must not fall into titles that are not on yet
    this.credits.inert = progress === 0;
  }

  private fitToWindow() {
    const onlyAddressBar =
      innerWidth === this.width && Math.abs(innerHeight - this.screen) <= ADDRESS_BAR;
    if (onlyAddressBar) return;
    this.width = innerWidth;
    this.screen = innerHeight;
    this.fitStory();
    this.moveTo(this.place);
  }

  private fitStory() {
    this.story.style.height = `${this.titlesStart * this.screen}px`;
  }
}
