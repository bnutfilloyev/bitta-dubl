import type { Engine } from '../engine/engine';
import { approach, clamp, lerp } from '../engine/math';
import type { Captions } from './captions';
import type { Playhead } from './playhead';
import { CRUISING_PACE } from './reading-pace';

/** The film goes on by itself when the visitor has done nothing for this long. */
const QUIET_SECONDS = 5;
/** In screens per second. The end titles roll at the pace of the last card, but never faster. */
const FASTEST_TITLES_PACE = 0.1;
/** In screens. The film stops this far before a set that has not arrived yet. */
const LOOK_AHEAD = 0.35;
/** A page that is this many screens away from the film was moved by the visitor. */
const VISITOR_MOVED = 0.06;
/** In screens. From here on the visitor reads the end titles, and the film leaves them alone. */
const TITLES_BEGUN = 0.35;
/** In screens. This close to the end, the button plays the film from the start. */
const END_MARGIN = 0.1;
/** The film takes this long to reach its full pace, and to stop in front of a missing set. */
const SPEED_UP_SECONDS = 1.4;
const SLOW_DOWN_SECONDS = 0.5;
/** How fast the pace adapts to the next caption, per second. */
const PACE_CHANGE = 1.6;

/**
 * playing: the film scrolls the page.
 * resting: the visitor has it and the film goes on after a quiet moment.
 * paused: it stays where it is until somebody presses the button.
 */
type State = 'playing' | 'resting' | 'paused';

/** Plays the film by itself, slowly enough to read the captions. */
export class Autoplay {
  onChange: (playing: boolean) => void = () => {};

  private state: State = 'paused';
  private secondsToWait = QUIET_SECONDS;
  /** where the film has moved the page to, in screens */
  private place = 0;
  private pace = CRUISING_PACE;
  /** 0..1, for a soft start and a soft stop in front of a missing set */
  private throttle = 0;

  constructor(
    private readonly engine: Engine,
    private readonly playhead: Playhead,
    private readonly captions: Captions,
  ) {}

  get isPlaying() {
    return this.state === 'playing';
  }

  /** The page has left the film: a search, the keyboard or the middle mouse button has moved it. */
  get hasLostPage() {
    return this.isPlaying && Math.abs(this.playhead.place - this.place) > VISITOR_MOVED;
  }

  /** `held` = the visitor touches the screen or reads, so the film must not start. */
  update(dt: number, held: boolean) {
    if (this.isPlaying) this.advance(dt);
    else if (this.state === 'resting' && !held) this.wait(dt);
  }

  toggle() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  pause() {
    this.changeTo('paused');
  }

  /** The visitor has the film now. A paused film stays paused. */
  handOver() {
    if (this.isPlaying) this.changeTo('resting');
    this.secondsToWait = QUIET_SECONDS;
  }

  /** Ends a pause. The film goes on after the next quiet moment. */
  release() {
    this.changeTo('resting');
  }

  /** Shortens the quiet moment of a resting film. */
  startIn(seconds: number) {
    this.secondsToWait = seconds;
  }

  /** The visitor is still there, so the quiet moment begins again. */
  postpone(seconds = QUIET_SECONDS) {
    this.secondsToWait = Math.max(this.secondsToWait, seconds);
  }

  private play() {
    const { playhead } = this;
    if (playhead.place >= playhead.end - END_MARGIN) playhead.jumpTo(0);
    this.throttle = 0;
    this.place = playhead.place;
    this.changeTo('playing');
  }

  private wait(dt: number) {
    const { engine, playhead } = this;
    const inTitles = playhead.place > engine.length + TITLES_BEGUN;
    // whoever asked the system for less motion starts the film with the button
    if (inTitles || playhead.isCutting || engine.quality.reducedMotion) return;
    this.secondsToWait -= dt;
    if (this.secondsToWait <= 0) this.play();
  }

  private advance(dt: number) {
    const { engine, playhead, captions } = this;
    const mustWait = engine.isWaitingFor(this.place + LOOK_AHEAD);
    const change = mustWait ? -dt / SLOW_DOWN_SECONDS : dt / SPEED_UP_SECONDS;
    this.throttle = clamp(this.throttle + change);
    const inTitles = playhead.place > engine.length;
    const wanted = inTitles ? Math.min(FASTEST_TITLES_PACE, captions.pace) : captions.pace;
    this.pace = lerp(this.pace, wanted, approach(PACE_CHANGE, dt));
    this.place += this.pace * this.throttle * dt;
    playhead.moveTo(this.place);
    if (this.place >= playhead.end) this.changeTo('resting');
  }

  private changeTo(state: State) {
    const wasPlaying = this.isPlaying;
    this.state = state;
    if (this.isPlaying !== wasPlaying) this.onChange(this.isPlaying);
  }
}
