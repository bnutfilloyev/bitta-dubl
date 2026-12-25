import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight } from '../../../effects/points';
import { clamp } from '../../../engine/math';
import '../chunks';
import { MISHAP } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { HEART_SIZE } from '../vapour/heart';
import fragmentShader from './sparks.frag.glsl?raw';
import vertexShader from './sparks.vert.glsl?raw';

/**
 * Sparks rise from the flask and fill the heart. When it bursts they fly apart: some go out, some
 * become bubbles, and the rest drift to the dress on the costume rail and circle around it.
 */
export class Sparks extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  /** `share` is the part of the sparks that the quality allows, 0..1. */
  constructor({ mouth, heart, dress }: Layout, shared: SharedUniforms, share: number) {
    const count = Math.round(9000 * share);
    const seeds = Float32Array.from({ length: count * 4 }, Math.random);
    super(
      new THREE.BufferGeometry()
        .setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
        .setAttribute('position', new THREE.Float32BufferAttribute(pointsInHeart(count), 3)),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          ...shared,
          uMouth: { value: mouth },
          uHeart: { value: heart },
          uDress: { value: dress },
          uFilmTime: { value: 0 },
          uFlight: { value: 0 },
          uHeartSize: { value: 0 },
          uBlush: { value: 0 },
          uIntensity: { value: 0 },
          uCanvasHeight: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 6;
    this.frustumCulled = false;
    followCanvasHeight(this);
  }

  update({ t, isInSight, beat, swell, blush, burst }: Moment) {
    const { uFilmTime, uFlight, uHeartSize, uBlush, uIntensity } = this.material.uniforms;
    uFilmTime.value = t;
    uFlight.value = clamp((t - MISHAP) / (1 - MISHAP));
    uHeartSize.value = HEART_SIZE * swell;
    uBlush.value = blush;
    uIntensity.value = 1 + 0.5 * beat * (1 - burst);
    this.visible = isInSight && t > 0.46;
  }
}

/** Random points in a heart of size 1, most of them close to its skin. */
function pointsInHeart(count: number) {
  const points: number[] = [];
  while (points.length < count * 3) {
    const x = Math.random() * 2.5 - 1.25;
    const y = Math.random() * 2.5 - 1.15;
    const z = Math.random() * 1.6 - 0.8;
    const field = heartField(x, y, z);
    const isDeepInside = field < -0.35;
    if (field > 0 || (isDeepInside && Math.random() < 0.72)) continue;
    points.push(x, y, z);
  }
  return points;
}

/** Below zero is inside. The same heart as in vapour/heart.frag.glsl. */
const heartField = (x: number, y: number, z: number) =>
  x * x + y * y + 2.25 * z * z - 1 - Math.cbrt((x * x + 0.1125 * z * z) * y ** 3);
