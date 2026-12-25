import type { Engine } from '../engine/engine';
import { downloaded } from '../engine/files';
import { approach, clamp, lerp } from '../engine/math';
import { setLineBreaks } from './typography';

/** Size of the first set and the rail, for the two texture sizes. */
const FIRST_BYTES = { full: 2.65e6, half: 2.3e6 };
/** A film leader counts from eight and never shows the one. */
const FIRST_DIGIT = 8;
const LAST_DIGIT = 2;
/** Progress before the first byte and after the last one. The rest is for preparing the set. */
const PROGRESS_AT_START = 0.04;
const PROGRESS_WHEN_LOADED = 0.94;
/** The softened progress never quite reaches 1, so the countdown ends here. */
const PROGRESS_DONE = 0.985;
/** How fast the shown progress follows the real one, per second. */
const PROGRESS_SPEED = 4.4;
/** Holds every digit a little longer, so that the last one is seen. */
const DIGIT_DELAY = 0.15;
/** the fade in styles/gate.css and a little more */
const FADE_MS = 1600;

const CALM_INSTRUCTIONS =
  '<b>Sahifani aylantirsangiz, film yuradi.</b><span>Oʻzi yurishi uchun yuqorida «Film oʻzi yursin» tugmasi bor.</span>';

/** The way in: a film leader that counts down while the first set loads, then the entry screen. */
export class Gate {
  private readonly leader = document.getElementById('leader')!;
  private readonly digit = document.getElementById('digit')!;
  private isReady = false;
  /** 0..1, follows the download softly */
  private progress = 0;
  private lastFrame = performance.now();
  private animationFrame = 0;

  constructor(
    private readonly engine: Engine,
    onEnter: (withSound: boolean) => void,
  ) {
    blockPage(true);
    if (engine.quality.reducedMotion) {
      this.leader.querySelector('.instructions')!.innerHTML = setLineBreaks(CALM_INSTRUCTIONS);
    }
    for (const button of this.leader.querySelectorAll<HTMLElement>('[data-enter]')) {
      button.addEventListener('click', () => onEnter(button.dataset.enter === 'with-sound'));
    }
    // the first button has the focus from the start, its ring appears with the first key
    addEventListener('keydown', () => document.documentElement.classList.add('keyboard'), {
      capture: true,
      once: true,
    });
    this.countDown(this.lastFrame);
  }

  /** The first set is ready, so the countdown runs out. */
  open() {
    this.isReady = true;
  }

  leave() {
    cancelAnimationFrame(this.animationFrame);
    blockPage(false);
    document.body.classList.add('ready');
    document.documentElement.classList.remove('hold');
    setTimeout(() => this.leader.remove(), FADE_MS);
  }

  private countDown(now: number) {
    const dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    const expected = FIRST_BYTES[this.engine.quality.tier === 'high' ? 'full' : 'half'];
    const loaded = clamp(downloaded.bytes / expected);
    const goal = this.isReady ? 1 : lerp(PROGRESS_AT_START, PROGRESS_WHEN_LOADED, loaded);
    this.progress = lerp(this.progress, goal, approach(PROGRESS_SPEED, dt));
    if (this.isReady && this.progress > PROGRESS_DONE) {
      this.showEntrance();
      return;
    }
    const digit = Math.ceil(FIRST_DIGIT * (1 - this.progress) + DIGIT_DELAY);
    this.digit.textContent = String(clamp(digit, LAST_DIGIT, FIRST_DIGIT));
    if (!this.engine.quality.reducedMotion) {
      this.leader.style.setProperty('--sweep', `${((now / 1000) % 1) * 360}deg`);
    }
    this.animationFrame = requestAnimationFrame((time) => this.countDown(time));
  }

  private showEntrance() {
    this.leader.classList.add('open');
    this.engine.start();
    this.leader.querySelector('button')!.focus({ preventScroll: true });
  }
}

/** While the entry screen is up, the keyboard stays on its buttons. */
function blockPage(blocked: boolean) {
  for (const id of ['hud', 'story', 'reel']) document.getElementById(id)!.inert = blocked;
}
