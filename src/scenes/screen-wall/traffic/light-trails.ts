import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import type { Moment } from '../moment';
import { randomOf } from '../random-of';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './light-trails.frag.glsl?raw';
import vertexShader from './light-trails.vert.glsl?raw';

const FULL = { trails: 56, segments: 96 };
const REDUCED = { trails: 24, segments: 56 };

/** The last number is how much the middle of the line bleaches. */
const RED = [1, 0.03, 0.012, 0.1];
const AMBER = [1, 0.26, 0.02, 0.55];
const GOLD = [1, 0.54, 0.09, 0.55];

/** The lights of other cars as in a long exposure. They part around the taxi. */
export class LightTrails extends THREE.Group {
  private readonly trails: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly reflection: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(shared: SharedUniforms, tier: Quality['tier']) {
    super();
    const { trails, segments } = tier === 'low' ? REDUCED : FULL;
    const ribbon = new THREE.PlaneGeometry(1, 2, segments, 1).translate(0.5, 0, 0);
    const geometry = instances(ribbon, attributesOf(trails));
    this.trails = createTrails(geometry, shared, false);
    this.trails.renderOrder = 4;
    this.reflection = createTrails(geometry, shared, true);
    this.reflection.renderOrder = -1;
    this.add(this.trails, this.reflection);
  }

  update({ t, presence, airLevel, drive }: Moment) {
    const growth = smoothstep(0.7, 0.82, t) * (1 - 0.45 * smoothstep(0.85, 0.895, t));
    this.visible = drive * presence > 0.004;
    for (const { material } of [this.trails, this.reflection]) {
      material.uniforms.uGrowth.value = 0.45 + growth * 0.85;
    }
    this.trails.material.uniforms.uIntensity.value = drive * airLevel;
    this.reflection.material.uniforms.uIntensity.value = drive * airLevel * 0.3;
  }
}

function createTrails(
  geometry: THREE.BufferGeometry,
  shared: SharedUniforms,
  isReflected: boolean,
) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      ...ADDITIVE,
      side: THREE.DoubleSide,
      defines: { REFLECTED: isReflected },
      uniforms: { ...shared, uIntensity: { value: 0 }, uGrowth: { value: 0 } },
      vertexShader,
      fragmentShader,
    }),
  );
  // the shader puts the trails in their places
  mesh.frustumCulled = false;
  return mesh;
}

/** Trails come in pairs, like the lamps of a car. */
function attributesOf(count: number) {
  const trails = Array.from({ length: count }, (_, i) => trailOf(i >> 1, i & 1));
  return {
    aPath: trails.map(({ path }) => path),
    aLook: trails.map(({ look }) => look),
    aColor: trails.map(({ color }) => color),
  };
}

function trailOf(pair: number, twin: number) {
  const near = randomOf(pair * 7.3 + 1);
  const high = randomOf(pair * 3.1 + 5);
  const phase = randomOf(pair * 9.7 + 8);
  const length = 6 + 8 * randomOf(pair * 5.9);
  const speed = 0.8 + 0.5 * randomOf(pair * 2.3);
  const halfWidth = 0.01 + 0.016 * randomOf(pair * 4.7 + 2) ** 2;
  const yellow = randomOf(pair * 2.7) > 0.86 ? AMBER : GOLD;

  const isOverRoof = pair % 7 === 3;
  if (isOverRoof) {
    const side = (near - 0.35) * 1.5 + twin * 0.1;
    const height = 1.3 + 0.55 * high;
    return { path: [side, height, phase, length], look: [speed, halfWidth, 0.5], color: yellow };
  }
  const isOncoming = pair % 2 === 0;
  const side = (0.25 + 1.55 * near * near + twin * 0.05) * (isOncoming ? 1 : -1);
  const height = isOncoming
    ? 0.13 + 1.15 * high * high + twin * 0.05
    : 0.11 + 0.36 * high + twin * 0.022;
  return {
    path: [side, height, phase, length],
    look: [speed, halfWidth, 0.55 + 0.6 * high],
    color: isOncoming ? yellow : RED,
  };
}
