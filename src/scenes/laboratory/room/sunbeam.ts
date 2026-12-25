import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Layout } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './sunbeam.frag.glsl?raw';
import vertexShader from './sunbeam.vert.glsl?raw';

const STEPS: Record<Quality['tier'], number> = { high: 14, mid: 10, low: 7 };

/** The beam starts a little in front of the glass, in metres. */
const FROM_GLASS = 0.04;
/** Here it has faded away. */
const END_Z = -4.25;

/** The light of the window in the haze of the room, with the shadows of glazing bars and bench. */
export class Sunbeam extends THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial> {
  /** carries the intensity as well */
  readonly color = new THREE.Color();

  constructor(
    { window: { left, right, bottom, top, z }, sun, bench }: Layout,
    shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    super(
      // the vertex shader stretches this box from the window into the room
      new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        defines: { STEPS: STEPS[tier] },
        uniforms: {
          ...shared,
          uSun: { value: sun.position },
          uWindow: { value: new THREE.Vector4(left, bottom, right, top) },
          uDepths: { value: new THREE.Vector2(z + FROM_GLASS, END_Z) },
          uBench: { value: new THREE.Vector2(bench.y, bench.frontZ) },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.material.uniforms.uColor = { value: this.color };
    // the vapour in front of the window hides the beam, not the other way round
    this.renderOrder = 4.8;
    this.frustumCulled = false;
  }
}
