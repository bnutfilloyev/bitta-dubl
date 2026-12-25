import * as THREE from 'three';
import fragmentShader from '../shaders/light-points.frag.glsl?raw';
import { ADDITIVE } from './blending';
import { followCanvasHeight } from './points';

/**
 * Soft round points that add light: motes, sparks, small lamps. The vertex shader writes `vColor`
 * and `gl_PointSize`, for which `uCanvasHeight` holds the height of the canvas in pixels.
 */
export class LightPoints extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(
    geometry: THREE.BufferGeometry,
    vertexShader: string,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    super(
      geometry,
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...uniforms, uCanvasHeight: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 6;
    followCanvasHeight(this);
  }
}
