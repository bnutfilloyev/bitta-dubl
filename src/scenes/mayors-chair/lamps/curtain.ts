import * as THREE from 'three';
import vertexShader from '../../../shaders/uv.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './curtain.frag.glsl?raw';
import { drawLace } from './draw-lace';

/** The house does not stand quite square to the lane. */
const WALL_ANGLE = Math.atan2(0.5, 5.55);
const BEHIND_FRAME = 0.035;

/** The lace curtain in the lit window. It moves a little, as if somebody had just passed. */
export class Curtain extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(window: THREE.Vector3, { uTime, uPower }: SharedUniforms) {
    super(
      new THREE.PlaneGeometry(0.87, 1.19),
      new THREE.ShaderMaterial({
        uniforms: { uTime, uPower, uLace: { value: drawLace() } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(window);
    this.rotation.y = WALL_ANGLE;
    this.translateZ(-BEHIND_FRAME);
  }
}
