import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { volumeTexture } from '../../../effects/volume-texture';
import { lerp } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import '../chunks';
import { CHAIRS } from '../cues';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './lamp-haze.frag.glsl?raw';
import vertexShader from './lamp-haze.vert.glsl?raw';
import type { SwingingLamps } from './swinging-lamps';

const SMOKE_SIZE = 32;
const STEPS: Record<Quality['tier'], number> = { high: 8, mid: 6, low: 5 };

/**
 * The cones of light under the lamps. Each is drawn in two halves, cut by a plane through its lamp
 * that faces the camera. So a chair stands inside its light, and not behind it.
 */
export class LampHaze extends THREE.Group {
  private readonly uniforms;

  constructor({ bulbs, aims }: SwingingLamps, shared: SharedUniforms, tier: Quality['tier']) {
    super();
    this.uniforms = {
      ...shared,
      uBulbs: { value: bulbs },
      uAims: { value: aims },
      uSmoke: { value: volumeTexture(randomBytes(SMOKE_SIZE ** 3), SMOKE_SIZE, THREE.RedFormat) },
      uIntensity: { value: 0 },
    };
    // both shapes are one unit high and hang down from the origin, the shader widens them
    const cone = new THREE.CylinderGeometry(1, 1, 1, 36, 1).translate(0, -0.5, 0);
    const middlePlane = new THREE.PlaneGeometry(2, 1).translate(0, -0.5, 0);
    const defines = { SMOKE_SIZE, STEPS: STEPS[tier], ...(tier !== 'low' && { FINE_SMOKE: 1 }) };
    this.add(
      this.createHalf(cone, THREE.FrontSide, defines),
      this.createHalf(middlePlane, THREE.DoubleSide, { ...defines, FAR_HALF: 1 }),
    );
  }

  update({ lamps, presence, groupPicture }: Moment) {
    this.visible = lamps.some((level) => level > 0);
    this.uniforms.uIntensity.value = lerp(0.3, 0.52, groupPicture) * presence;
  }

  private createHalf(
    shape: THREE.BufferGeometry,
    side: THREE.Side,
    defines: Record<string, number>,
  ) {
    const mesh = new THREE.Mesh(
      instances(shape, { aLamp: Array.from({ length: CHAIRS }, (_, i) => [i]) }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side,
        defines,
        uniforms: this.uniforms,
        vertexShader,
        fragmentShader,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    return mesh;
  }
}

const randomBytes = (count: number) =>
  Uint8Array.from({ length: count }, () => Math.random() * 256);
