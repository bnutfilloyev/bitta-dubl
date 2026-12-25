import { lerp } from './math';
import { lighter } from './quality';
import type { Quality } from './types';

/** Milliseconds for one picture of the first set above which the full film has no chance. */
const HOPELESS_MS = 50;
/** A picture that takes longer than this counts as slow, in seconds. */
const SLOW_FRAME = 0.027;
/** The same when the browser itself caps the rate at 30 pictures a second. */
const SLOW_FRAME_CAPPED = 0.045;
const RESOLUTION_STEP = 0.8;
/** Work that takes less than this share of the time available is not what makes a picture late. */
const HEADROOM = 0.8;
/** Milliseconds for one picture above which two steps are taken at once. */
const DOUBLE_STEP_MS = 55;
/** Share of slow pictures, 0..1, above which quality is taken away. */
const TOO_MANY_SLOW = 0.6;
/** Below this share a step has helped. */
const FEW_SLOW = 0.3;
/** Below this share, and with a mean time per picture under EASY_FRAME, the film runs with ease. */
const HARDLY_ANY_SLOW = 0.08;
/** In seconds, a little more than one picture takes at 60 a second. */
const EASY_FRAME = 0.0185;
/** So many easy seconds give one step back. */
const CALM_SECONDS = 12;
/** How often something else may hold the rate down before the governor stops looking. */
const MAX_CAPPED_ROUNDS = 5;

export interface GovernedEngine {
  quality: Quality;
  /** Milliseconds one whole picture really takes, from the first call to the last pixel. */
  timeFrame(repeats: number): number;
  /** Changes how sharp the picture is. */
  setSharpness(pixelRatio: number, msaa: number): void;
}

/**
 * Takes quality away only from a machine that has shown it cannot keep up: first the resolution,
 * step by step, then the textures and effects of the sets still to come. Slow pictures alone prove
 * nothing, because a browser may cap the rate (iPhone Low Power Mode: 30 a second). So the work
 * itself is timed, and a machine that could go faster keeps the full picture.
 */
export class PerformanceGovernor {
  /** steps taken away so far */
  private steps = 0;
  private givenUp = false;
  /** a step has helped, so this machine really is too weak for the full picture */
  private proven = false;
  private steppedBack = false;
  private slowFrame = SLOW_FRAME;
  private cappedRounds = 0;
  /** milliseconds per picture before the first step */
  private costBefore = 0;
  private readonly full: { pixelRatio: number; msaa: number };

  // measured since the last change
  private frames = 0;
  private seconds = 0;
  private meanFrame = 0;
  /** 0..1, share of slow pictures lately */
  private slowness = 0;
  private calmSeconds = 0;

  constructor(private readonly engine: GovernedEngine) {
    this.full = { pixelRatio: engine.quality.pixelRatio, msaa: engine.quality.msaa };
  }

  /**
   * Times a few pictures behind the entry screen. Only a machine far too weak for the full film
   * starts lighter, so that nobody watches the first shot as a slide show.
   */
  rehearse() {
    if (document.hidden) return;
    const cost = this.engine.timeFrame(6);
    this.forget();
    if (cost <= HOPELESS_MS) return;
    this.makeLighter();
    if (cost > HOPELESS_MS * 2) this.makeLighter();
    this.steps = 1;
    this.proven = true;
    const wanted = this.quality.pixelRatio * Math.sqrt((HOPELESS_MS * 0.6) / cost);
    this.sharpen(Math.max(this.lowestPixelRatio, wanted));
  }

  /** Call once per drawn picture with the time since the last one. */
  observe(dt: number) {
    if (document.hidden || this.givenUp) return;
    this.seconds += dt;
    if (++this.frames < 20 || this.seconds < 2) return;
    this.meanFrame = lerp(this.meanFrame || dt, Math.min(dt, 0.1), 0.05);
    this.slowness = lerp(this.slowness, dt > this.slowFrame ? 1 : 0, Math.min(0.1, dt * 1.2));
    const isEasy = this.meanFrame < EASY_FRAME && this.slowness < HARDLY_ANY_SLOW;
    this.calmSeconds = Math.max(0, this.calmSeconds + (isEasy ? dt : -dt * 2));

    // once only: a bad moment must not cost the whole film
    if (this.steps && !this.steppedBack && this.calmSeconds > CALM_SECONDS) {
      this.steppedBack = true;
      this.steps--;
      const sharper = Math.min(this.full.pixelRatio, this.quality.pixelRatio / RESOLUTION_STEP);
      this.sharpen(sharper, this.full.msaa);
      return;
    }
    if (this.steps && this.seconds > 4 && this.slowness < FEW_SLOW) this.proven = true;
    if (this.slowness > TOO_MANY_SLOW && !this.isAtFloor) this.takeAway();
  }

  private takeAway() {
    const cost = this.engine.timeFrame(3);
    this.forget();
    const allowed = this.slowFrame * 1000 * HEADROOM;
    if (cost < allowed) {
      this.rateIsCapped();
      return;
    }
    if (!this.steps) this.costBefore = cost;
    const triedEnough = this.steps > 1 || (this.steps === 1 && this.atLowestResolution);
    if (!this.proven && triedEnough) {
      if (cost > this.costBefore * 0.9) {
        // fewer pixels bring nothing here
        this.giveUp();
        return;
      }
      this.proven = true;
    }
    const takesTwoSteps = cost > DOUBLE_STEP_MS;
    const onlyLighterIsLeft = this.atLowestResolution && !this.steps;
    if (this.proven || takesTwoSteps || onlyLighterIsLeft) this.makeLighter();
    if (this.atLowestResolution) return;
    this.steps += takesTwoSteps ? 2 : 1;
    const step = takesTwoSteps ? RESOLUTION_STEP ** 2 : RESOLUTION_STEP;
    this.sharpen(Math.max(this.lowestPixelRatio, this.quality.pixelRatio * step));
  }

  /** The machine is fast enough, something outside holds the rate down. */
  private rateIsCapped() {
    this.slowFrame = SLOW_FRAME_CAPPED;
    this.givenUp = ++this.cappedRounds > MAX_CAPPED_ROUNDS;
    if (this.steps && !this.proven) {
      this.steps = 0;
      this.sharpen(this.full.pixelRatio, this.full.msaa);
    }
  }

  private giveUp() {
    this.givenUp = true;
    this.sharpen(this.full.pixelRatio, this.full.msaa);
  }

  private get quality() {
    return this.engine.quality;
  }

  private get lowestPixelRatio() {
    return this.quality.touch ? 1 : 0.8;
  }

  private get atLowestResolution() {
    return this.quality.pixelRatio <= this.lowestPixelRatio;
  }

  /** Nothing is left to take away, so timing more pictures would only cost time. */
  private get isAtFloor() {
    const isLightest = lighter(this.quality).tier === this.quality.tier;
    return this.atLowestResolution && (this.proven || !this.steps) && isLightest;
  }

  private makeLighter() {
    this.engine.quality = lighter(this.quality);
  }

  private sharpen(pixelRatio: number, msaa = this.quality.tier === 'low' ? 0 : this.full.msaa) {
    this.engine.setSharpness(pixelRatio, msaa);
    this.forget();
  }

  private forget() {
    this.frames = 0;
    this.seconds = 0;
    this.meanFrame = 0;
    this.slowness = 0;
    this.calmSeconds = 0;
  }
}
