import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import type { Quality, SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import steamVertex from './steam.vert.glsl?raw';

/** The fire in the stove by the door, and the kettle that steams on it. */
export class Stove extends THREE.Group {
  private readonly glow: Glow;
  /** one of the live lamps of the set */
  private readonly lamp: THREE.Color;

  constructor({ group, anchors, quality, uniforms }: SceneContext, shared: SharedUniforms) {
    super();
    this.glow = new Glow(anchors.fire, 0.85, '#ff5a18', 0.13);
    this.add(this.glow, new LightPoints(steamFrom(anchors.kettle, quality), steamVertex, shared));

    const { x, y, z } = group.localToWorld(anchors.fire.clone());
    uniforms.uLampPosition.value[0].set(x, y, z, 0.55);
    this.lamp = uniforms.uLampColor.value[0];
  }

  update({ fire, airLevel }: Moment) {
    this.glow.update(fire * airLevel);
    this.lamp.setRGB(1, 0.25, 0.04).multiplyScalar(fire * airLevel);
  }
}

function steamFrom({ x, y, z }: THREE.Vector3, quality: Quality) {
  const count = Math.round(34 * Math.max(0.5, quality.particles));
  const rows = Array.from({ length: count }, () => [x, y, z, Math.random()]);
  return interleavedPoints(new Float32Array(rows.flat()), { position: 3, aSeed: 1 });
}
