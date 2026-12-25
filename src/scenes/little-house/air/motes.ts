import { LightPoints } from '../../../effects/light-points';
import { scatteredPoints } from '../../../effects/points';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './motes.vert.glsl?raw';

/** Dust that fills the room and shows the pattern of the light it floats through. */
export class Motes extends LightPoints {
  constructor(shared: SharedUniforms, quality: Quality) {
    super(scatteredPoints(Math.round(3600 * quality.particles)), vertexShader, shared);
  }
}
