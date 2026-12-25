import * as THREE from 'three';
import { Dust } from '../../effects/dust';
import { LightBeam } from '../../effects/light-beam';
import { lerp } from '../../engine/math';
import type { SceneContext } from '../../engine/types';
import { nextTo } from './layout';
import type { Moment } from './moment';
import { LIVE_LAMP } from './shared-uniforms';

/** How far it lights up the things around the chair, in metres. */
const REACH = 2.1;

/** The spotlight on the chair: its beam, the motes in it, and its light on the things around. */
export class Spotlight extends THREE.Group {
  private readonly beam: LightBeam;
  private readonly motes: Dust;
  private readonly lampColor: THREE.Color;

  constructor({ group, anchors: { chair }, quality, uniforms }: SceneContext) {
    super();
    const from = nextTo(chair, -0.35, 6.8, 0.5);
    this.beam = new LightBeam({
      from,
      to: chair,
      startRadius: 0.16,
      endRadius: 1.16,
      color: '#fff0c4',
      intensity: 0.15,
      fade: 0.26,
      smoke: 1,
    });
    this.motes = new Dust({
      center: new THREE.Vector3(0.6, 2.3, -6.3),
      size: new THREE.Vector3(9, 4.4, 8),
      count: Math.round(1700 * quality.particles),
      color: '#d8ffc4',
      pointSize: 2.3,
      ambient: 0.05,
      cone: { from, to: chair, startRadius: 0.2, endRadius: 1.15 },
    });
    this.add(this.beam, this.motes);

    const { x, y, z } = group.localToWorld(nextTo(chair, -0.2, 3.4, 0.5));
    uniforms.uLampPosition.value[LIVE_LAMP.spotlight].set(x, y, z, REACH);
    this.lampColor = uniforms.uLampColor.value[LIVE_LAMP.spotlight];
  }

  update({ spotlight, spotlightBeam, presence, time }: Moment) {
    this.beam.update(spotlightBeam * presence, time);
    this.motes.update(lerp(0.55, 1.5, spotlight) * presence, time);
    this.lampColor.setRGB(2.6, 2, 1.15).multiplyScalar(spotlight);
  }
}
