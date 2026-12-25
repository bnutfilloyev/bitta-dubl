import * as THREE from 'three';
import { loadSet } from '../engine/baked-set';
import { createBakedUniforms } from '../engine/baked-surface';
import type { Engine } from '../engine/engine';
import { isMissing, isOffline } from '../engine/files';
import { lerp, smoothstep } from '../engine/math';
import { placeOnRing, SEATS, seatAngle } from '../engine/ring';
import { sleep } from '../engine/sleep';
import type { Grade, LastShot } from '../engine/types';
import { Chair } from './chair';
import { CraneShot } from './crane-shot';
import { CUES } from './cues';
import { FarSets } from './far-sets';
import { Reel } from './reel';

/** The light on the rail, until the last shot turns it up. */
const RAIL_POWER = 0.5;

/**
 * The last shot. The camera turns round for the first time, finds the empty chair, stands behind
 * it, then cranes up until the whole stage reads as a reel of film.
 */
export class Finale implements LastShot {
  readonly length = 7.4;
  readonly grade: Partial<Grade> = { contrast: 1.1, gain: [1.03, 1, 0.95], bloom: 1 };
  ready = false;
  complete = false;
  onLampStrike = () => {};

  private readonly root = new THREE.Group();
  private readonly reel = new Reel();
  private readonly farSets: FarSets;
  private readonly railUniforms = createBakedUniforms();
  private readonly chair: Chair;
  private readonly crane: CraneShot;
  private firstRail?: THREE.Object3D;
  private started = false;

  constructor(private readonly engine: Engine) {
    // the chair looks out between the last set and the first one
    const chairAngle = seatAngle(engine.slots.length - 0.5) - Math.PI * 2;
    this.chair = new Chair(chairAngle);
    this.crane = new CraneShot(chairAngle);
    this.farSets = new FarSets(engine, () => this.onLampStrike());
    this.root.add(this.reel, this.chair.group, this.farSets.group);
    engine.scene.add(this.root);
  }

  async loadRail() {
    const suffix = this.engine.quality.tier === 'high' ? '_m' : '_s';
    let root: THREE.Object3D;
    try {
      ({ root } = await loadSet('rail', this.railUniforms, suffix));
    } catch (error) {
      console.warn('The rail did not load, the film goes on without it', error);
      return;
    }
    for (let seat = 0; seat < SEATS; seat++) {
      const segment = new THREE.Group();
      placeOnRing(segment, seat);
      segment.add(seat ? root.clone() : root);
      this.engine.scene.add(segment);
      this.firstRail ??= segment;
    }
  }

  async load() {
    if (this.started) return;
    this.started = true;
    await this.loadChair();
    await this.engine.warmup.prepare(this.root);
    this.ready = true;
    await this.farSets.load();
    this.complete = true;
  }

  update(t: number) {
    const { engine, chair } = this;
    this.root.visible = true;
    this.crane.startFrom(engine.lastCameraRow);
    const fov = this.crane.pose(engine, t);
    if (this.firstRail) this.firstRail.visible = true;
    this.railUniforms.uPower.value = lerp(RAIL_POWER, 1.1, smoothstep(...CUES.railBrightens, t));
    chair.update(engine, t);
    this.farSets.update(t);
    this.reel.update(t, engine.time);
    return { fov, shift: this.crane.shift(engine.camera.aspect, engine.titles, t) };
  }

  hide() {
    // the opening shot looks across the stage, right at the chair
    this.root.visible = false;
    this.railUniforms.uPower.value = RAIL_POWER;
    // the first piece of rail would run through the projector of the first set
    if (this.firstRail) {
      this.firstRail.visible = this.engine.position > this.engine.slots[0].end + 0.3;
    }
  }

  private async loadChair() {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.chair.load(this.engine.quality);
        return;
      } catch (error) {
        console.warn('The chair of the last shot did not load', error);
        if (isMissing(error)) this.engine.onOutdated();
        if (!isOffline(error) && attempt >= 3) return;
        await sleep(3000);
      }
    }
  }
}
