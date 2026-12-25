import { Soundtrack } from '../audio/soundtrack';
import type { Engine } from '../engine/engine';
import { Autoplay } from './autoplay';
import { Captions } from './captions';
import { mountEndTitles } from './end-titles';
import { Gate } from './gate';
import { Hud } from './hud';
import { listenToKeyboard } from './keyboard';
import { placeChapters } from './placed-chapter';
import { Playhead } from './playhead';
import { ScreenLock } from './screen-lock';
import { ScrollHint } from './scroll-hint';
import { Timeline } from './timeline';
import { VideoWindow } from './video-window';
import { Visitor } from './visitor';

/** Seconds until the film goes on by itself. */
const START_AFTER = { entry: 1.6, cut: 1.8, sceneAction: 8 };
/** How loud the lamp relay clicks, 0..1. */
const RELAY_VOLUME = { finale: 0.8, chapter: 0.7, cut: 0.5 };
/** By then the countdown has given way to the entry screen, so the browser is free again. */
const PREPARE_SOUND_AFTER_MS = 900;

export interface Page {
  /** Where the visitor is, in screens. The end titles go on counting after the film. */
  readonly place: number;
  /** The first set is ready: the visitor may enter. */
  openGate(): void;
  enter(withSound?: boolean): void;
  /** Jumps to a place on the film, in screens. */
  goTo(position: number): void;
  /** Stops the self-running film until the visitor starts it again. */
  pause(): void;
}

export const mountPage = (engine: Engine): Page => new FilmPage(engine);

/** Everything around the picture. Ties the parts of the page to each other and to the engine. */
class FilmPage implements Page {
  private readonly soundtrack = new Soundtrack();
  private readonly playhead: Playhead;
  private readonly captions: Captions;
  private readonly timeline: Timeline;
  private readonly autoplay: Autoplay;
  private readonly visitor: Visitor;
  private readonly gate: Gate;
  private readonly hud: Hud;
  private scrollHint?: ScrollHint;
  private hasEntered = false;

  constructor(private readonly engine: Engine) {
    const chapters = placeChapters(engine);
    this.captions = new Captions(chapters);
    mountEndTitles(() => this.replay());
    this.playhead = new Playhead(engine);
    this.timeline = new Timeline(engine, chapters, (place) => this.travelTo(place));
    this.autoplay = new Autoplay(engine, this.playhead, this.captions);
    this.visitor = new Visitor(this.autoplay, () => this.handOver());
    this.gate = new Gate(engine, (withSound) => this.enter(withSound));
    this.hud = new Hud({
      togglePlay: () => this.autoplay.toggle(),
      toggleSound: () => this.setSound(!this.soundtrack.enabled),
      showTitles: () => this.travelTo(this.playhead.titlesStart),
    });
    this.connect();
    this.mountVideoWindow();
  }

  get place() {
    const { playhead, engine } = this;
    return playhead.place > engine.length ? playhead.place : engine.position;
  }

  openGate() {
    this.gate.open();
    setTimeout(() => this.soundtrack.prepare(), PREPARE_SOUND_AFTER_MS);
  }

  enter(withSound = false) {
    // Enter can press the button once more while the entry screen fades
    if (this.hasEntered) return;
    this.hasEntered = true;
    this.scrollHint = new ScrollHint();
    this.gate.leave();
    if (withSound) this.setSound(true);
    this.soundtrack.leaderBeep();
    this.engine.start();
    this.autoplay.release();
    this.autoplay.startIn(START_AFTER.entry);
    listenToKeyboard({
      togglePlay: () => this.autoplay.toggle(),
      step: (direction) => this.step(direction),
      handOver: () => this.handOver(),
    });
  }

  goTo(position: number) {
    this.dismissScrollHint();
    this.playhead.jumpTo(position);
  }

  pause() {
    this.autoplay.pause();
  }

  private connect() {
    const { engine, soundtrack, captions, playhead, autoplay } = this;
    engine.onFrame = (dt) => this.update(dt);
    engine.finale.onLampStrike = () => soundtrack.strikeLamp(RELAY_VOLUME.finale);
    this.timeline.onChapter = ({ id }) => {
      soundtrack.enterScene(id);
      if (this.hasEntered) soundtrack.strikeLamp(RELAY_VOLUME.chapter);
    };

    captions.onAction = (sceneId) => this.startAction(sceneId);

    playhead.onScroll = () => {
      if (autoplay.hasLostPage) this.handOver();
      else autoplay.postpone();
    };
    playhead.onCutDone = () => {
      soundtrack.strikeLamp(RELAY_VOLUME.cut);
      autoplay.startIn(START_AFTER.cut);
    };

    const screenLock = new ScreenLock();
    autoplay.onChange = (playing) => {
      this.hud.setPlaying(playing);
      if (playing) screenLock.hold();
      else screenLock.release();
    };

    const updateSound = () => soundtrack.suspend(document.hidden);
    document.addEventListener('visibilitychange', updateSound);
    addEventListener('touchend', updateSound, { passive: true });
  }

  /** Film and sound rest while a video plays over them. */
  private mountVideoWindow() {
    const { engine, soundtrack } = this;
    const video = new VideoWindow();
    video.onOpen = () => {
      this.handOver();
      soundtrack.duck(true);
      engine.stop();
    };
    video.onClose = () => {
      soundtrack.duck(false);
      engine.start();
    };
  }

  private update(dt: number) {
    const { engine, captions } = this;
    document.body.classList.toggle('waiting', engine.isWaitingFor(engine.position));
    this.autoplay.update(dt, this.visitor.isHolding);
    captions.update(engine.position);
    engine.rig.cardRoom = captions.room;
    this.timeline.update(engine.position);
    this.soundtrack.update(engine.velocity);
  }

  private setSound(on: boolean) {
    this.soundtrack.setEnabled(on);
    this.hud.setSound(on);
  }

  private step(direction: 1 | -1) {
    const inTitles = this.playhead.place > this.engine.length;
    // the end titles come after the last chapter, so one step back from them leads into it
    const place = this.timeline.neighbour(inTitles && direction < 0 ? 0 : direction);
    if (place !== undefined) this.travelTo(place);
    else if (!inTitles) this.travelTo(this.playhead.titlesStart);
  }

  private startAction(sceneId: string) {
    this.handOver();
    this.autoplay.startIn(START_AFTER.sceneAction);
    this.engine.slots.find(({ def }) => def.id === sceneId)?.runtime?.action?.();
    this.soundtrack.playMagic();
  }

  private replay() {
    this.autoplay.release();
    this.travelTo(0);
  }

  private travelTo(place: number) {
    this.handOver();
    this.playhead.travelTo(place);
  }

  /** The visitor has the film now. */
  private handOver() {
    this.autoplay.handOver();
    this.dismissScrollHint();
  }

  private dismissScrollHint() {
    this.scrollHint?.dismiss();
    this.scrollHint = undefined;
  }
}
