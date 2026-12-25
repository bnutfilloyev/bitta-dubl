import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Tube } from '../layout';
import type { Moment } from '../moment';
import vertexShader from '../object-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './escaping-fire.frag.glsl?raw';

const STEPS: Record<Quality['tier'], number> = { high: 26, mid: 16, low: 10 };

/** The space in front of the glass that the flames can fill, in metres from its middle. */
const SPACE = new THREE.Box3(
  new THREE.Vector3(-0.79, -0.39, -0.01),
  new THREE.Vector3(1.11, 1.71, 0.61),
);

/** Fire that comes out of the last tube: a small ray-marched volume. */
export class EscapingFire extends THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial> {
  /** the camera, seen from the middle of the glass */
  private readonly localEye: THREE.Vector3;

  constructor({ center, facing }: Tube, shared: SharedUniforms, tier: Quality['tier']) {
    const size = SPACE.getSize(new THREE.Vector3());
    const middle = SPACE.getCenter(new THREE.Vector3());
    const localEye = new THREE.Vector3();
    super(
      new THREE.BoxGeometry(size.x, size.y, size.z).translate(middle.x, middle.y, middle.z),
      new THREE.ShaderMaterial({
        // the flames hide what is behind them instead of washing it out
        ...PREMULTIPLIED,
        defines: { STEPS: STEPS[tier] },
        uniforms: {
          ...shared,
          uEscape: { value: 0 },
          uBrightness: { value: 0 },
          uLocalEye: { value: localEye },
          uLowerCorner: { value: SPACE.min },
          uUpperCorner: { value: SPACE.max },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.localEye = localEye;
    this.position.copy(center);
    this.rotation.y = Math.atan2(facing.x, facing.z);
    this.renderOrder = 8;
    this.frustumCulled = false;
  }

  update({ escape, flicker, presence }: Moment, camera: THREE.Camera) {
    this.visible = escape > 0.01 && presence > 0.01;
    const { uEscape, uBrightness } = this.material.uniforms;
    uEscape.value = escape;
    // the flames tremble half as much as the light that they throw
    uBrightness.value = 0.49 + 0.5 * flicker;
    this.worldToLocal(this.localEye.copy(camera.position));
  }
}
