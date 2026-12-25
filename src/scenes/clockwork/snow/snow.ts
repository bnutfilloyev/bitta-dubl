import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight, scatteredPoints } from '../../../effects/points';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import blownVertex from './blown-snow.vert.glsl?raw';
import fallingVertex from './falling-snow.vert.glsl?raw';
import fragmentShader from './snow.frag.glsl?raw';

/** Snow falls with the film, rises when it runs backwards and hangs in the air when it stops. */
class Snow extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(
    count: number,
    private readonly level: number,
    vertexShader: string,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    super(
      scatteredPoints(count),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          ...uniforms,
          uFilmTime: { value: 0 },
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uGold: { value: 0 },
          uCanvasHeight: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 6;
    followCanvasHeight(this);
  }

  update({ t, time, airLevel, dusk, gold }: Moment) {
    const { uniforms } = this.material;
    uniforms.uFilmTime.value = t;
    uniforms.uTime.value = time;
    uniforms.uIntensity.value = airLevel * this.level * lerp(1, 0.7, dusk);
    uniforms.uGold.value = gold;
  }
}

/** Fills the tower. The flakes flare up inside the shafts of sunlight. */
export class FallingSnow extends Snow {
  constructor({ quality }: SceneContext, sunlight: Record<string, THREE.IUniform>) {
    super(Math.round(3400 * quality.particles), 0.8, fallingVertex, {
      ...sunlight,
      uShaftLight: { value: 0 },
    });
  }

  override update(moment: Moment) {
    super.update(moment);
    this.material.uniforms.uShaftLight.value = lerp(moment.day, 1.2, moment.gold);
  }
}

/** Blows in through the broken pane and comes down on the steps of the gallery. */
export class BlownSnow extends Snow {
  constructor({ quality }: SceneContext, hole: THREE.Vector3, landing: THREE.Vector3) {
    super(Math.round(900 * quality.particles), 0.7, blownVertex, {
      uHole: { value: hole },
      uLanding: { value: landing },
    });
  }
}
