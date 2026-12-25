import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight, scatteredPoints } from '../../../effects/points';
import '../chunks';
import type { FlaskUniforms } from './flask';
import fragmentShader from './flask-bubbles.frag.glsl?raw';
import vertexShader from './flask-bubbles.vert.glsl?raw';

/** Bubbles that climb through the potion, more and faster ones when it boils. */
export class FlaskBubbles extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  /** `share` is the part of the bubbles that the quality allows, 0..1. */
  constructor(uniforms: FlaskUniforms, share: number) {
    super(
      scatteredPoints(Math.round(170 * share) + 30),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...uniforms, uCanvasHeight: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 3;
    this.frustumCulled = false;
    followCanvasHeight(this);
  }
}
