import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './mist-beam.frag.glsl?raw';
import vertexShader from './mist-beam.vert.glsl?raw';

const UP = new THREE.Vector3(0, 1, 0);

/** Metres. */
const LENGTH = 9;
const CONE_COSINE = 0.935;
const CONE_TANGENT = Math.tan(Math.acos(CONE_COSINE));

const STEPS: Record<Quality['tier'], number> = { high: 10, mid: 9, low: 9 };

/**
 * A headlight in the mist. The shader marches through the cone and asks the shadow map of the scarf
 * at every step, so the wool throws a red shaft and the trunk a dark one.
 */
export class MistBeam extends THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial> {
  private readonly lamp: THREE.Vector3;
  private readonly fromLamp = new THREE.Vector3();

  constructor(
    index: number,
    smoke: THREE.Texture,
    private readonly shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    super(
      new THREE.CylinderGeometry(LENGTH * CONE_TANGENT * 1.04, 0.03, LENGTH, 40).translate(
        0,
        LENGTH / 2,
        0,
      ),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        defines: {
          LAMP: index,
          STEPS: STEPS[tier],
          BEAM_LENGTH: LENGTH.toFixed(1),
          CONE_COSINE,
        },
        uniforms: {
          ...shared,
          uLevel: { value: 0 },
          uRedShaft: { value: 0 },
          uIsInside: { value: false },
          uSmoke: { value: smoke },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.lamp = shared.uHeadlights.value[index];
    this.position.copy(this.lamp);
    this.renderOrder = 5;
    this.frustumCulled = false;
  }

  update(level: number, redShaft: number) {
    const direction = this.shared.uHeadlightDirection.value;
    this.quaternion.setFromUnitVectors(UP, direction);
    const isInside = this.contains(this.shared.uEye.value, direction);
    const { uniforms } = this.material;
    uniforms.uLevel.value = level;
    uniforms.uRedShaft.value = redShaft;
    uniforms.uIsInside.value = isInside;
    // from inside only the far wall of the cone is drawn, and the ground stands in front of it
    this.material.depthTest = !isInside;
    this.visible = level > 0.004;
  }

  /** The cone is taken a little larger, because the near plane of the camera needs room. */
  private contains(point: THREE.Vector3, direction: THREE.Vector3) {
    this.fromLamp.copy(point).sub(this.lamp);
    const along = this.fromLamp.dot(direction);
    const beside = Math.sqrt(Math.max(0, this.fromLamp.lengthSq() - along ** 2));
    return along > -0.1 && along < LENGTH + 0.1 && beside < along * CONE_TANGENT * 1.06 + 0.12;
  }
}
