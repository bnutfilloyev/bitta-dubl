import * as THREE from 'three';
import { CameraRig } from './camera-rig';
import { GpuWarmup } from './gpu';
import { Grading } from './grading';
import { KeyframeTrack } from './keyframe-track';
import { strikeLamp } from './lamp';
import { approach, clamp, lerp, smoothstep } from './math';
import { PerformanceGovernor, type GovernedEngine } from './performance-governor';
import { Pipeline } from './pipeline';
import { ARRIVAL, cameraKeyToRow, DEPARTURE, rowToPose, type CameraPose } from './ring';
import { createSlot, isLost, SetStreamer, type Slot, type StreamerHost } from './set-streamer';
import type { CameraKey, LastShot, Quality, SceneDef } from './types';

/** Dark stretch of rail between two sets, in screens. */
const GAP = 0.55;
/** 120 Hz screens draw every second refresh: an even 60 looks calmer than a rate that jumps. */
const MIN_FRAME_MS = 9.5;
const BACKGROUND = 0x020203;
/**
 * How the sets make way for the last shot, as shares of it: their lamps go out, their small copies
 * take over, and behind the back of the camera they are freed.
 */
const SETS_LEAVE = { lampsOut: [0.02, 0.1], freed: 0.3 } as const;

/** A machine this slow is known after two pictures. More of them would only stop the film. */
const STOP_TIMING_MS = 120;

/** Used until a set has loaded and brought its own camera move. */
const DEFAULT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.5, pos: [0, -1, 1.8], look: [0, 7, 1.5], fov: 38 },
  DEPARTURE,
];

/**
 * Plays the film. Everything on screen follows `position`, which counts in screens of scrolling
 * and moves softly towards `target`.
 */
export class Engine implements GovernedEngine, StreamerHost {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  readonly rig = new CameraRig();
  readonly camera = this.rig.camera;
  readonly warmup: GpuWarmup;
  readonly slots: Slot[] = [];
  readonly finale: LastShot;
  /** where the last shot starts */
  readonly finaleStart: number;
  /** length of the whole film */
  readonly length: number;

  position = 0;
  target = 0;
  velocity = 0;
  time = 0;
  /** 0..1, how far the end titles have come in */
  titles = 0;

  /** The server no longer has the files of this version of the site. */
  onOutdated: () => void = () => {};
  /** Runs once per picture, right before it is drawn. */
  onFrame: (dt: number) => void = () => {};

  private readonly pipeline: Pipeline;
  private readonly streamer: SetStreamer;
  private readonly governor: PerformanceGovernor;
  private readonly grading = new Grading();
  private readonly row: number[] = [];
  private readonly pose: CameraPose = {
    position: new THREE.Vector3(),
    target: new THREE.Vector3(),
    fov: 40,
  };
  private track: KeyframeTrack;
  private lastTick = 0;
  private fade = { now: 0, target: 0 };
  private sizeChanged = false;
  private timing = false;
  private nextFrame = 0;
  /** `quality.pixelRatio` belongs to this screen at this browser zoom */
  private readonly screenRatio = devicePixelRatio;

  constructor(
    readonly canvas: HTMLCanvasElement,
    public quality: Quality,
    scenes: SceneDef[],
    createLastShot: (engine: Engine) => LastShot,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.setClearColor(BACKGROUND, 1);
    // reading the shader log makes the browser wait for the graphics card
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.scene.background = new THREE.Color(BACKGROUND);

    this.pipeline = new Pipeline(this.renderer, this.scene, this.camera, quality);
    this.warmup = new GpuWarmup(this.renderer, this.scene, this.camera, this.pipeline.sceneBuffer);
    this.governor = new PerformanceGovernor(this);

    let start = 0;
    scenes.forEach((def, seat) => {
      const slot = createSlot(def, seat, start);
      this.slots.push(slot);
      this.scene.add(slot.group);
      start = slot.end + GAP;
    });
    this.streamer = new SetStreamer(this.slots, this);
    this.track = this.buildTrack();
    this.finaleStart = this.slots[this.slots.length - 1].end;
    this.finale = createLastShot(this);
    this.length = this.finaleStart + this.finale.length;

    addEventListener('resize', () => (this.sizeChanged = true));
    this.fitToWindow();
  }

  /** The entry screen and the film both ask for it, whoever comes first. */
  start() {
    if (this.nextFrame) return;
    let drawn = 0;
    const loop = (now: number) => {
      this.nextFrame = requestAnimationFrame(loop);
      if (now - drawn < MIN_FRAME_MS) return;
      drawn = now;
      this.tick(now / 1000);
    };
    this.nextFrame = requestAnimationFrame(loop);
  }

  /** The last picture stays on screen. */
  stop() {
    cancelAnimationFrame(this.nextFrame);
    this.nextFrame = 0;
  }

  /** Jumps without a move. */
  seek(position: number) {
    this.position = this.target = clamp(position, 0, this.length);
  }

  /** 0 = picture, 1 = black. The change is soft. */
  fadeTo(level: number) {
    this.fade.target = level;
  }

  slotAt(position: number) {
    const next = this.slots.findIndex((slot) => position < slot.start - GAP / 2);
    return this.slots[next < 0 ? this.slots.length - 1 : Math.max(next - 1, 0)];
  }

  load(seat: number) {
    return this.streamer.load(seat);
  }

  /** The picture for this place is still on its way. */
  isWaitingFor(position: number) {
    if (position >= this.finaleStart) return !this.finale.ready;
    const slot = this.slotAt(position);
    return slot.state !== 'ready' && !isLost(slot);
  }

  rehearse() {
    this.governor.rehearse();
  }

  /** The camera keys that end the last scene. The finale takes over from there. */
  get lastCameraRow() {
    return this.track.rows[this.track.rows.length - 1];
  }

  onCameraKnown() {
    this.track = this.buildTrack();
  }

  setSharpness(pixelRatio: number, msaa: number) {
    this.quality = { ...this.quality, pixelRatio, msaa };
    this.pipeline.setMsaa(msaa);
    this.fitToWindow();
  }

  timeFrame(repeats: number) {
    const gl = this.renderer.getContext();
    const pixel = new Uint8Array(4);
    let fastest = Infinity;
    this.timing = true;
    try {
      for (let i = 0; i <= repeats; i++) {
        const started = performance.now();
        this.tick(started / 1000);
        // reading a pixel back waits until the graphics card has finished
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        if (i > 0) fastest = Math.min(fastest, performance.now() - started);
        if (i > 1 && fastest > STOP_TIMING_MS) break;
      }
    } finally {
      this.timing = false;
    }
    return fastest;
  }

  /** Draws one picture. `now` is in seconds. */
  tick(now: number) {
    // a new size empties the canvas, so it is applied right before the next picture is drawn
    if (this.sizeChanged) this.fitToWindow();
    const elapsed = Math.max(0.001, now - this.lastTick);
    const dt = Math.min(0.05, elapsed);
    this.lastTick = now;
    this.time += dt;

    this.move(dt);
    const inFinale = clamp((this.position - this.finaleStart) / this.finale.length);
    this.stream(inFinale);
    this.placeCamera(inFinale, dt);
    this.updateScenes(inFinale, dt);
    this.updateGrade(inFinale, dt);
    this.onFrame(dt);
    if (!this.timing && !this.warmup.busy) this.governor.observe(Math.min(elapsed, 0.25));
    this.pipeline.render(dt);
  }

  private move(dt: number) {
    const before = this.position;
    const rate = this.quality.reducedMotion ? 30 : 5.2;
    this.position = lerp(this.position, this.target, approach(rate, dt));
    if (Math.abs(this.target - this.position) < 1e-5) this.position = this.target;
    this.velocity = lerp(this.velocity, (this.position - before) / dt, approach(13, dt));
    this.rig.followPointer(dt);
  }

  private stream(inFinale: number) {
    const { seat } = this.slotAt(this.position);
    if (inFinale < SETS_LEAVE.lampsOut[1]) {
      this.streamer.loadAhead(this.position, this.target, (position) => this.slotAt(position));
    }
    if (inFinale > SETS_LEAVE.freed) this.streamer.freeAll();
    else this.streamer.freeFar(seat);

    const { touch, tier } = this.quality;
    const setsLeft = this.slots.length - 1 - seat;
    const nearEnd = setsLeft < (touch ? 1 : tier === 'high' ? 3 : 2);
    const lineIsFree = this.slots.every((slot) => slot.state !== 'loading');
    if (this.target > this.finaleStart - 2 || (nearEnd && lineIsFree)) void this.finale.load();
  }

  private placeCamera(inFinale: number, dt: number) {
    if (this.position > this.finaleStart) {
      const { fov, shift } = this.finale.update(inFinale);
      this.rig.frame(fov, dt, shift);
      return;
    }
    this.finale.hide();
    rowToPose(this.track.sample(this.position, this.row), this.pose);
    this.rig.moveTo(this.pose, this.time, this.quality.reducedMotion);
    this.rig.frame(this.pose.fov, dt);
  }

  private updateScenes(inFinale: number, dt: number) {
    const { seat } = this.slotAt(this.position);
    for (const slot of this.slots) {
      const near = Math.abs(slot.seat - seat) <= 1 && inFinale < SETS_LEAVE.lampsOut[1];
      slot.group.visible = near && slot.state === 'ready';
      if (!slot.group.visible || !slot.runtime) continue;
      slot.warmth = Math.min(1, slot.warmth + dt * 1.6);
      const power =
        this.lampLevel(slot) *
        smoothstep(0, 1, slot.warmth) *
        (slot.def.exposure ?? 1) *
        (1 - smoothstep(...SETS_LEAVE.lampsOut, inFinale));
      const { uTime, uPower, uEye } = slot.uniforms;
      uTime.value = this.time;
      uPower.value = power;
      slot.group.worldToLocal(uEye.value.copy(this.camera.position));
      const away = Math.max(slot.start - this.position, this.position - slot.end, 0);
      slot.runtime.update({
        t: clamp((this.position - slot.start) / slot.def.length),
        dt,
        time: this.time,
        velocity: this.velocity,
        presence: clamp(1 - away / GAP) * Math.min(1, power * 1.5),
      });
    }
  }

  /** The lamps strike with two blinks when the camera arrives. Tied to scroll, so it rewinds. */
  private lampLevel(slot: Slot) {
    const arrival = clamp((this.position - (slot.start - GAP * 0.95)) / (GAP * 0.9));
    const leaving = smoothstep(slot.end + GAP * 0.35, slot.end + GAP * 1.3, this.position);
    const level = slot.seat === 0 ? 1 : strikeLamp(arrival);
    return lerp(0.035, 1, level) * lerp(1, 0.1, leaving);
  }

  private updateGrade(inFinale: number, dt: number) {
    const { grade } = this.slotAt(this.position).def;
    this.grading.moveTowards(inFinale > SETS_LEAVE.lampsOut[0] ? this.finale.grade : grade, dt);
    this.fade.now = lerp(this.fade.now, this.fade.target, approach(7, dt));
    this.pipeline.grade(this.grading.current, this.fade.now, this.time, this.quality.reducedMotion);
  }

  private fitToWindow() {
    this.sizeChanged = false;
    // a window can be zero pixels wide for a moment
    const [width, height] = [Math.max(innerWidth, 1), Math.max(innerHeight, 1)];
    const zoom = devicePixelRatio / this.screenRatio;
    this.pipeline.setSize(width, height, this.quality.pixelRatio * zoom);
    this.camera.aspect = width / height;
    this.track = this.buildTrack();
  }

  private cameraOf({ camera, uprightCamera, uprightBelow = 1 }: SceneDef, baked?: CameraKey[]) {
    const isUpright = innerWidth < innerHeight * uprightBelow;
    return (isUpright ? uprightCamera : undefined) ?? camera ?? baked ?? DEFAULT_CAMERA;
  }

  private buildTrack() {
    return new KeyframeTrack(
      this.slots.flatMap(({ def, seat, start, end, bakedCamera }) =>
        this.cameraOf(def, bakedCamera).map((key) =>
          cameraKeyToRow(key, lerp(start, end, key.t), seat),
        ),
      ),
    );
  }
}
