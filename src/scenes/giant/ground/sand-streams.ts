import * as THREE from 'three';
import { plateau } from '../../../engine/math';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import type { Ground } from './ground';
import fragmentShader from './sand-streams.frag.glsl?raw';
import vertexShader from './sand-streams.vert.glsl?raw';

/** Snakes of sand that the wind drives over the ground, and the shadow of the hand on them. */
export class SandStreams extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(ground: Ground, hand: THREE.Vector3, shared: SharedUniforms) {
    super(
      ground.sheet(0.03),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          ...shared,
          uLevel: { value: 0 },
          uHand: { value: new THREE.Vector2(hand.x, hand.z) },
          uHandShadow: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 2;
    this.frustumCulled = false;
  }

  update({ t, gust, airLevel }: Moment) {
    const { uLevel, uHandShadow } = this.material.uniforms;
    uLevel.value = (0.55 + 0.45 * gust) * airLevel;
    uHandShadow.value = plateau(t, 0.68, 0.755, 0.81, 0.88);
  }
}
