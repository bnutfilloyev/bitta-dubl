import * as THREE from 'three';
import type { SceneContext } from '../../engine/types';
import clothPatch from './cloth-patch.glsl?raw';
import vanish from './vanish.glsl?raw';

/** A wave that starts at the cap and makes everything else in the room invisible. */
export class VanishingRoom {
  private readonly radius = { value: 0 };

  constructor({ group, nodes, uniforms }: SceneContext) {
    const { bake_env, bake_props, bake_stage, bake_hero, dyn_cap } = nodes;
    const middleOfCap = dyn_cap.position.clone().add(new THREE.Vector3(0, 0.15, 0));
    const vanishing = {
      uniforms: {
        uTime: uniforms.uTime,
        uVanishRadius: this.radius,
        uVanishCenter: { value: group.localToWorld(middleOfCap) },
      },
      declarations: vanish,
      finish: 'light = vanish(light);',
    };
    for (const { mesh } of [bake_env, bake_props, bake_stage]) {
      mesh.material.extend({ ...vanishing, key: 'magic-cap room' });
    }
    // the table with the cloth on which the cap stands
    bake_hero.mesh.material.extend({
      ...vanishing,
      key: 'magic-cap table',
      uniforms: { ...vanishing.uniforms, uWorldToSet: uniforms.uWorldToSet },
      declarations: vanish + clothPatch,
      light: 'light = patchCloth(light);',
    });
  }

  /** `radius` is how far the wave has come, in metres. */
  update(radius: number) {
    this.radius.value = radius;
  }
}
