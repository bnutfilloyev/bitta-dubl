import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { Glow } from '../../../effects/glow';
import type { Quality } from '../../../engine/types';
import vertexShader from '../../../shaders/position.vert.glsl?raw';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './lantern-haze.frag.glsl?raw';

const STEPS = { high: 22, mid: 16, low: 13 };
/** In front of the house, from its door down to the floor. In the axes of the house. */
const HAZE = new THREE.Box3(
  new THREE.Vector3(-1.75, -0.79, 0.13),
  new THREE.Vector3(1.75, 0.5, 3.5),
);

/** The lamp in the finished house. The haze carries the stars of its windows down to the floor. */
export class Lantern extends THREE.Group {
  private readonly flame: Glow;
  private readonly halo: Glow;
  private readonly haze: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;

  constructor(
    lamp: THREE.Vector3,
    houseToSet: THREE.Matrix4,
    shared: SharedUniforms,
    quality: Quality,
  ) {
    super();
    this.flame = new Glow(lamp, 0.17, '#ffb060', 2.2);
    this.halo = new Glow(lamp.clone().add(new THREE.Vector3(0, 0.04, 0.25)), 1.7, '#ff9238', 0.2);
    this.haze = new THREE.Mesh(
      boxGeometry(HAZE).applyMatrix4(houseToSet),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        // the camera passes close above the box and may dip into it, so the far sides are drawn
        side: THREE.BackSide,
        // the bench stands in front of them, and the shader lets the haze end there by itself
        depthTest: false,
        defines: { STEPS: STEPS[quality.tier] },
        uniforms: {
          ...shared,
          uHazeMin: { value: HAZE.min },
          uHazeMax: { value: HAZE.max },
          uIntensity: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.haze.frustumCulled = false;
    this.haze.renderOrder = 5;
    this.add(this.flame, this.halo, this.haze);
  }

  update({ lamp, airLevel, hazeLevel }: Moment) {
    this.flame.update(lamp * airLevel);
    this.halo.update(lamp * airLevel);
    this.haze.visible = lamp * hazeLevel > 0.004;
    this.haze.material.uniforms.uIntensity.value = 0.11 * hazeLevel;
  }
}

function boxGeometry(box: THREE.Box3) {
  const { x, y, z } = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  return new THREE.BoxGeometry(x, y, z).translate(center.x, center.y, center.z);
}
