import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { Glow } from '../../../effects/glow';
import { clamp } from '../../../engine/math';
import { MISHAP } from '../cues';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './burst.frag.glsl?raw';
import vertexShader from './burst.vert.glsl?raw';

/** The flash is still green when it starts. */
const FLASH = {
  green: new THREE.Color('#c8ffb0').multiplyScalar(0.8),
  pink: new THREE.Color('#ff9ccf'),
};

/** How long the shock ring grows, as a share of the scene. */
const GROWTH = 0.085;

/** The moment of the mishap: a flash, rays, a streak across the lens and a ring that grows. */
export class Burst extends THREE.Group {
  private readonly rays: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly flash: Glow;

  constructor(center: THREE.Vector3, shared: SharedUniforms) {
    super();
    this.rays = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        depthTest: false,
        uniforms: { ...shared, uGrown: { value: 0 }, uFlash: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.rays.position.copy(center);
    this.rays.renderOrder = 8;
    this.rays.frustumCulled = false;
    this.flash = new Glow(center, 3.6, FLASH.pink, 0.8);
    this.add(this.rays, this.flash);
  }

  update({ t, presence, isInSight, flash, pink }: Moment) {
    const { uGrown, uFlash } = this.rays.material.uniforms;
    uGrown.value = clamp((t - MISHAP + 0.003) / GROWTH);
    uFlash.value = flash;
    this.rays.visible = isInSight && t > MISHAP - 0.015 && t < MISHAP + GROWTH;
    this.flash.color.lerpColors(FLASH.green, FLASH.pink, pink);
    this.flash.update(flash * presence);
  }
}
