import * as THREE from 'three';
import { Dust } from '../../../effects/dust';
import { clamp, lerp, plateau } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { Sunbeam } from './sunbeam';

const COLOR = { before: new THREE.Color('#ffb56a'), after: new THREE.Color('#ff7a8e') };

/** The low sun behind the window, and the dust in its light. */
export class Sunlight extends THREE.Group {
  private readonly beam: Sunbeam;
  private readonly motes: Dust;

  constructor(layout: Layout, shared: SharedUniforms, { tier, particles }: Quality) {
    super();
    const { position, target } = layout.sun;
    this.beam = new Sunbeam(layout, shared, tier);
    this.motes = new Dust({
      center: new THREE.Vector3(0.3, 1.7, -5),
      size: new THREE.Vector3(5.6, 2.8, 4.6),
      count: Math.round(1500 * particles),
      color: '#cfeee6',
      pointSize: 2.1,
      ambient: 0.1,
      cone: {
        from: position.clone().lerp(target, 0.46),
        to: target,
        startRadius: 0.5,
        endRadius: 0.8,
      },
    });
    this.add(this.beam, this.motes);
  }

  update({ t, time, presence, power, pink }: Moment) {
    // the beam makes room for the light of the vapour
    const clear = lerp(1, 0.15, plateau(t, 0.29, 0.41, 0.6, 0.74));
    this.beam.color
      .lerpColors(COLOR.before, COLOR.after, pink)
      .multiplyScalar(clamp(power) * presence * 0.24 * clear * (1 - 0.3 * pink));
    this.motes.update(presence * 0.9, time);
  }
}
