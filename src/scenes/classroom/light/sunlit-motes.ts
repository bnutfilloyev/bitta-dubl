import { LightPoints } from '../../../effects/light-points';
import { scatteredPoints } from '../../../effects/points';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { Sunlight } from './sunlight';
import vertexShader from './sunlit-motes.vert.glsl?raw';

/** Dust that lights up where the sun comes through the windows. */
export class SunlitMotes extends LightPoints {
  constructor({ quality, uniforms }: SceneContext, sunlight: Sunlight) {
    super(scatteredPoints(Math.round(3000 * quality.particles)), vertexShader, {
      ...sunlight.uniforms,
      uTime: uniforms.uTime,
      uIntensity: { value: 0 },
    });
  }

  update({ airLevel, sun }: Moment) {
    this.material.uniforms.uIntensity.value = airLevel * 1.15 * sun;
  }
}
