import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight, scatteredPoints } from '../../../effects/points';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './snow.frag.glsl?raw';
import vertexShader from './snow.vert.glsl?raw';

interface SnowOptions {
  /** the box in which the flakes drift */
  middle: THREE.Vector3;
  size: THREE.Vector3;
  count: number;
  /** direction and speed, a flake adds its own share */
  drift: THREE.Vector3;
  flakeSize: number;
  /** brightness outside the headlights */
  ambient: number;
}

/** Snow in the wind: grey at dusk, sparks inside the beams, red behind the scarf. */
class Snow extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(options: SnowOptions, shared: SharedUniforms) {
    const { middle, size, count, drift, flakeSize, ambient } = options;
    super(
      scatteredPoints(count),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          ...shared,
          uMiddle: { value: middle },
          uSize: { value: size },
          uDrift: { value: drift },
          uFlakeSize: { value: flakeSize },
          uAmbient: { value: ambient },
          uPresence: { value: 0 },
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

  update(presence: number) {
    this.material.uniforms.uPresence.value = presence;
    this.visible = presence > 0.004;
  }
}

/** Fills the set. */
export const farSnow = (shared: SharedUniforms, particles: number) =>
  new Snow(
    {
      middle: new THREE.Vector3(0, 2.6, -5.4),
      size: new THREE.Vector3(15, 5.2, 13),
      count: Math.round(2600 * particles),
      drift: new THREE.Vector3(1.05, -0.62, 0.55),
      flakeSize: 4,
      ambient: 0.62,
    },
    shared,
  );

/** Finer flakes around the tree, which show up mostly in the beams. */
export const snowInBeams = (shared: SharedUniforms, particles: number) =>
  new Snow(
    {
      middle: new THREE.Vector3(0.4, 1.5, -4.6),
      size: new THREE.Vector3(8, 2.6, 5.5),
      count: Math.round(1500 * particles),
      drift: new THREE.Vector3(1.3, -0.52, 0.7),
      flakeSize: 2.6,
      ambient: 0.2,
    },
    shared,
  );
