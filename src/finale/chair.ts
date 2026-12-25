import * as THREE from 'three';
import { Dust } from '../effects/dust';
import { Glow } from '../effects/glow';
import { LightBeam } from '../effects/light-beam';
import { loadSet } from '../engine/baked-set';
import { createBakedUniforms } from '../engine/baked-surface';
import type { Engine } from '../engine/engine';
import { clamp, lerp, smoothstep } from '../engine/math';
import type { Quality } from '../engine/types';
import { Cap } from './cap';
import { CUES } from './cues';
import { Monitor } from './monitor';
import { Steam } from './steam';

/** The empty chair in its pool of light, a cap on its seat, a monitor and hot tea beside it. */
export class Chair {
  readonly group = new THREE.Group();
  private readonly uniforms = createBakedUniforms();
  private readonly seat = new THREE.Vector3();
  private live?: { shaft: LightBeam; motes: Dust; steam: Steam; cap: Cap; monitor: Monitor };

  /** The chair looks along `angle`, out to the sets. */
  constructor(angle: number) {
    this.group.rotation.y = Math.PI - angle;
    this.group.updateMatrixWorld(true);
  }

  async load(quality: Quality) {
    const set = await loadSet('finale', this.uniforms, quality.textureSuffix);
    const { lamp: spot, seat, tea, monitor: monitorPlace } = set.anchors;
    this.group.localToWorld(this.seat.copy(seat));

    const shaft = lightFrom(spot);
    const motes = motesUnder(spot, Math.round(1500 * quality.particles));
    const lamp = new Glow(spot.clone().setY(spot.y - 0.15), 1.5, '#ffe0ac', 0.8);
    lamp.update(1);
    const steam = new Steam(tea);
    const cap = await Cap.load(seat);
    const monitor = new Monitor(monitorPlace);
    this.live = { shaft, motes, steam, cap, monitor };
    this.group.add(set.root, shaft, motes, lamp, steam, cap, monitor);
  }

  /** `t` is 0..1 inside the last shot. */
  update({ camera, time, position, length }: Engine, t: number) {
    if (!this.live) return;
    const arrived = smoothstep(...CUES.chairAir, t);
    const closeUp = 1 - smoothstep(...CUES.chairFades, t);
    const power = lerp(0.25, 1.55, smoothstep(...CUES.chairLit, t));
    this.uniforms.uPower.value = power;

    // near the chair the shaft would lie over the picture like fog
    const distance = clamp((camera.position.distanceTo(this.seat) - 3) / 16);
    const haze = lerp(0.35, 1, closeUp) * lerp(0.13, 1, smoothstep(0, 1, distance));
    const { shaft, motes, steam, cap, monitor } = this.live;
    shaft.update(arrived * haze, time);
    motes.update(arrived * closeUp, time);
    steam.update(arrived * closeUp * 0.55, time);
    cap.update(power * 0.95, time);
    monitor.update(time, position / length);
  }
}

const lightFrom = (lamp: THREE.Vector3) =>
  new LightBeam({
    from: lamp,
    to: new THREE.Vector3(0, -0.2, 0),
    startRadius: 0.1,
    endRadius: 1.75,
    color: '#ffd7a0',
    intensity: 0.26,
    fade: 0.5,
    smoke: 0.95,
  });

const motesUnder = (lamp: THREE.Vector3, count: number) =>
  new Dust({
    center: new THREE.Vector3(0.1, 2.4, 0),
    size: new THREE.Vector3(3.4, 4.8, 3.4),
    count,
    color: '#ffe2b8',
    pointSize: 2.3,
    ambient: 0.02,
    cone: { from: lamp, to: new THREE.Vector3(), startRadius: 0.1, endRadius: 1.7 },
  });
