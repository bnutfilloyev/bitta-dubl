import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';
import { Flames } from './flames';
import { CATCHES_AT, flameAt } from './schedule';
import { Sparks } from './sparks';

/** The flame lights the post and the snow from a little above and in front of the wick. */
const FLAME_ABOVE_WICK = new THREE.Vector3(0, 0.02, 0.02);

/** Seven lanterns on the railing. They catch one after the other while dusk falls. */
export class Lanterns extends THREE.Group {
  /** what the lanterns give to the surfaces around them: world position in xyz, brightness in w */
  readonly lights: THREE.Vector4[];
  private readonly flames: Flames;
  private readonly sparks: Sparks;

  constructor({ group, anchors, quality }: SceneContext) {
    super();
    const wicks = CATCHES_AT.map((_, i) => anchors[`wick_${i}`]);
    this.lights = wicks.map((wick) => {
      const { x, y, z } = group.localToWorld(wick.clone().add(FLAME_ABOVE_WICK));
      return new THREE.Vector4(x, y, z, 0);
    });
    this.flames = new Flames(wicks);
    this.sparks = new Sparks(wicks, anchors.dial, quality.tier === 'low' ? 60 : 130);
    this.add(this.flames, this.sparks);
  }

  update(moment: Moment) {
    const { t, time, presence, power } = moment;
    const brightness = CATCHES_AT.map((catchesAt) => flameAt(t, catchesAt) * presence);
    this.lights.forEach((light, i) => {
      const flicker = 0.94 + 0.06 * Math.sin(time * 9 + i * 7) * Math.sin(time * 5.3 + i * 3);
      light.w = brightness[i] * flicker * 1.9 * Math.min(1, power);
    });
    this.flames.update(brightness, time);
    this.sparks.update(moment);
  }
}
