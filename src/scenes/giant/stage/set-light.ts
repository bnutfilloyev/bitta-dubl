import * as THREE from 'three';
import { lerp, plateau } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';

/** Colour of the baked light while the storm darkens the set, 1 = as baked. */
const STORM_TINT = { r: 0.74, g: 0.69, b: 0.52 };

const GIANT_TO_WHIRLWIND_LAMP = new THREE.Vector3(0, 1.5, 0.8);

/** What the storm does to the baked light: the lamps get dim, the whirlwind lights the village. */
export class SetLight {
  private readonly tint: THREE.Color;
  private readonly whirlwindColor: THREE.Color;

  constructor({ group, anchors, uniforms }: SceneContext) {
    this.tint = uniforms.uTint.value;
    this.whirlwindColor = uniforms.uLampColor.value[1];
    const lamp = group.localToWorld(anchors.giant.clone().add(GIANT_TO_WHIRLWIND_LAMP));
    uniforms.uLampPosition.value[1].set(lamp.x, lamp.y, lamp.z, 2.6);
  }

  update({ t, time }: Moment) {
    const storm = plateau(t, 0.18, 0.46, 0.84, 1);
    const { r, g, b } = STORM_TINT;
    this.tint.setRGB(lerp(1, r, storm), lerp(1, g, storm), lerp(1, b, storm));

    const flicker = 0.8 + 0.2 * Math.sin(time * 1.7);
    const whirlwind = plateau(t, 0.3, 0.42, 0.52, 0.66) * flicker;
    this.whirlwindColor.setRGB(1.2 * whirlwind, 0.78 * whirlwind, 0.18 * whirlwind);
  }
}
