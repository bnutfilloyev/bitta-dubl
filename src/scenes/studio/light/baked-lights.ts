import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import { textureUniform } from '../../../engine/texture-uniform';
import type { SceneContext } from '../../../engine/types';
import type { EmberPath } from '../fire/ember-path';
import type { Moment } from '../moment';
import mixLights from './baked-lights.glsl?raw';

/** From the cold flash of the last tube to the colour of its fire. */
export const FLASH_COLOR = new THREE.Color(0.62, 0.8, 0.95);
export const FIRE_COLOR = new THREE.Color(1, 0.3, 0.046);

/**
 * The light that the tubes, the flames and the embers throw on the set. Each of the six was baked
 * on its own, with real shadows. Here they get their colour and level and are added up.
 */
export class BakedLights {
  private readonly colors = Array.from({ length: 6 }, () => new THREE.Color());
  private readonly riverEnds = new THREE.Vector2();

  /** `ranges` has the brightest value of each light, for every part of the set that has them. */
  constructor(
    context: SceneContext,
    ranges: Record<string, number[]>,
    private readonly path: EmberPath,
  ) {
    const shared = {
      uLightColor: { value: this.colors },
      uRiverEnds: { value: this.riverEnds },
      uWorldToSet: context.uniforms.uWorldToSet,
    };
    for (const [part, range] of Object.entries(ranges)) {
      context.nodes[part].mesh.material.extend({
        key: 'studio lights',
        uniforms: {
          ...shared,
          uTubeLights: textureUniform(context, `${part}_a`),
          uTubeRange: { value: new THREE.Vector3().fromArray(range) },
          uFireLights: textureUniform(context, `${part}_b`),
          uFireRange: { value: new THREE.Vector3().fromArray(range, 3) },
        },
        declarations: mixLights,
        light: 'light += bakedLights(vMapUv, vPositionWorld);',
      });
    }
  }

  update(moment: Moment) {
    const { tubes, ignition, escape, river, power, presence } = moment;
    const [heartbeat, chalk, forest, fire, flames, embers] = this.colors;
    heartbeat.setRGB(0.3, 1, 0.72).multiplyScalar(power * tubes[0].light * 1.7);
    chalk.setRGB(0.82, 0.92, 1).multiplyScalar(power * tubes[1].light * 1.15);
    forest.setRGB(0.76, 0.95, 1).multiplyScalar(power * tubes[2].light * 1.6);
    fire
      .lerpColors(FLASH_COLOR, FIRE_COLOR, ignition)
      .multiplyScalar(power * tubes[3].light * lerp(1.3, 2.9 + 0.2 * escape, ignition));
    flames.setRGB(1, 0.31, 0.05).multiplyScalar(power * moment.flames * 2.9);
    embers.setRGB(1, 0.27, 0.036).multiplyScalar(power * presence * moment.emberLight * 2.8);
    this.riverEnds.set(this.path.xAt(river.tail), this.path.xAt(river.head));
  }
}
