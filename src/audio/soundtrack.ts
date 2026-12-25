import { clamp } from '../engine/math';
import { playLampRelay } from './lamp-relay';
import { playLeaderBeep } from './leader-beep';
import { moodOf } from './moods';
import { buildOrchestra, type Orchestra } from './orchestra';

const VOLUME = 0.85;
/** Time constants in seconds. */
const FADE = { onOff: 0.25, duck: 0.3 };
/** The fade out is over by then. */
const SUSPEND_AFTER_MS = 1200;
/** Between two parts of the preparation, long enough for a few pictures. */
const PREPARATION_PAUSE_MS = 60;

declare global {
  interface Navigator {
    /** only Safari has it */
    readonly audioSession?: { type: string };
  }
}

/** The sound of the film. All of it is synthesised, there are no recordings. */
export class Soundtrack {
  private on = false;
  private sceneId = '';
  private construction?: Generator<void, Orchestra>;
  private orchestra?: Orchestra;
  private suspendTimer = 0;

  get enabled() {
    return this.on;
  }

  /** Call it while the entry screen is up. The sound is then ready when the visitor turns it on. */
  prepare() {
    if (this.buildNextPart()) window.setTimeout(() => this.prepare(), PREPARATION_PAUSE_MS);
  }

  /** Call it from a click or a key press: a browser keeps a page silent until then. */
  setEnabled(on: boolean) {
    this.on = on;
    window.clearTimeout(this.suspendTimer);
    if (on) this.fadeIn();
    else this.fadeOut();
  }

  enterScene(id: string) {
    if (id === this.sceneId) return;
    this.sceneId = id;
    this.playMood();
  }

  /** Call once per picture. The velocity is in screens per second. */
  update(scrollVelocity: number) {
    const { playing } = this;
    if (!playing) return;
    const speed = clamp(Math.abs(scrollVelocity) * 0.8);
    playing.projector.update(speed, this.sceneId === 'cinema');
    playing.dutar.update(moodOf(this.sceneId));
  }

  strikeLamp(volume: number) {
    if (this.playing) playLampRelay(this.playing.mixer, volume);
  }

  leaderBeep() {
    if (this.playing) playLeaderBeep(this.playing.mixer);
  }

  /** The cap goes on. */
  playMagic() {
    this.playing?.dutar.playMagic();
  }

  /** Falls silent while a video plays over the film. */
  duck(on: boolean) {
    if (this.playing) fadeTo(this.playing, on ? 0 : VOLUME, FADE.duck);
  }

  /**
   * Call it when the page goes to the background, when it comes back and after a touch: iOS stops
   * the sound by itself and never starts it again.
   */
  suspend(hidden: boolean) {
    if (!this.playing) return;
    const { context } = this.playing.mixer;
    const change = hidden ? context.suspend() : context.resume();
    // iOS may refuse to resume outside a touch, the next touch tries again
    change.catch(() => {});
  }

  /** The voices while the sound is on. */
  private get playing() {
    return this.on ? this.orchestra : undefined;
  }

  /** Returns false when nothing is left to build. */
  private buildNextPart() {
    this.construction ??= buildOrchestra(this.on);
    try {
      const part = this.construction.next();
      // a generator that has ended goes on returning, but without a value
      if (part.done) this.orchestra ??= part.value;
      return !part.done;
    } catch {
      // no Web Audio, as on an iPhone in lockdown mode: the film is silent
      return false;
    }
  }

  private fadeIn() {
    // an iPhone switched to silent still plays a film
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    while (this.buildNextPart());
    if (!this.orchestra) return;
    void this.orchestra.mixer.context.resume();
    fadeTo(this.orchestra, VOLUME, FADE.onOff);
    this.playMood();
  }

  private fadeOut() {
    if (!this.orchestra) return;
    const { context } = this.orchestra.mixer;
    fadeTo(this.orchestra, 0, FADE.onOff);
    this.suspendTimer = window.setTimeout(() => void context.suspend(), SUSPEND_AFTER_MS);
  }

  private playMood() {
    const mood = moodOf(this.sceneId);
    this.playing?.air.glideTo(mood);
    this.playing?.drone.glideTo(mood);
  }
}

function fadeTo({ mixer: { context, master } }: Orchestra, volume: number, timeConstant: number) {
  master.gain.setTargetAtTime(volume, context.currentTime, timeConstant);
}
