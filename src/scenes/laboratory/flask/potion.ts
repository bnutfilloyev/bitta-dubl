import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Layout } from '../layout';
import setSpaceVertex from '../set-space.vert.glsl?raw';
import type { FlaskUniforms } from './flask';
import fragmentShader from './potion.frag.glsl?raw';

const STEPS: Record<Quality['tier'], number> = { high: 32, mid: 20, low: 14 };

/** The potion ends just below the rim. */
const TOP = 0.458;
/** Keeps the liquid off the glass, or the two surfaces would flicker. */
const GAP = 0.0006;

/**
 * Fills the flask to the top. The shader cuts the potion off at its level and marches through it.
 */
export class Potion extends THREE.Mesh<THREE.LatheGeometry, THREE.ShaderMaterial> {
  constructor({ flask, flaskProfile }: Layout, uniforms: FlaskUniforms, tier: Quality['tier']) {
    const wall = flaskProfile
      .filter(({ y }) => y < TOP)
      .map(({ x, y }) => new THREE.Vector2(Math.max(0, x - GAP), y));
    super(
      new THREE.LatheGeometry([...wall, new THREE.Vector2(0, TOP)], 72),
      new THREE.ShaderMaterial({
        ...PREMULTIPLIED,
        side: THREE.DoubleSide,
        defines: { STEPS: STEPS[tier] },
        uniforms: { ...uniforms, uFlask: { value: flask } },
        vertexShader: setSpaceVertex,
        fragmentShader,
      }),
    );
    this.renderOrder = 2;
    this.frustumCulled = false;
  }
}
