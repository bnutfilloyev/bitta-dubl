import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import { MISHAP } from '../cues';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './heart.frag.glsl?raw';
import { VapourBox } from './vapour-box';

/** Half the height of the heart, more or less, in metres. */
export const HEART_SIZE = 0.25;

const STEPS: Record<Quality['tier'], number> = { high: 26, mid: 20, low: 15 };

/** Width, height and depth of the box around the heart, in sizes of the heart. */
const BOX = new THREE.Vector3(2.62, 2.5, 1.75);

/** When the vapour of the heart appears, and when the last of it has gone. */
const APPEARS = 0.515;
const GONE = MISHAP + 0.085;

/** The vapour gathers into a heart above the flask. It beats, blushes, and flies apart. */
export class Heart extends THREE.Group {
  private readonly vapour: VapourBox;
  private readonly halo: Glow;

  constructor(
    center: THREE.Vector3,
    private readonly shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    super();
    this.vapour = new VapourBox(center, STEPS[tier], fragmentShader, {
      ...shared,
      uHeart: { value: center },
      uSize: { value: 0 },
      uGathered: { value: 0 },
      uBeat: { value: 0 },
      uBlush: { value: 0 },
      uBurst: { value: 0 },
    });
    const behindHeart = center.clone().add(new THREE.Vector3(0, 0, -0.1));
    this.halo = new Glow(behindHeart, 1.5, '#ffffff', 0.3);
    this.halo.renderOrder = 1;
    this.add(this.vapour, this.halo);
  }

  update({ t, presence, isInSight, heart, beat, swell, blush, burst }: Moment) {
    const { uSize, uGathered, uBeat, uBlush, uBurst } = this.vapour.material.uniforms;
    const gathered = heart * (1 - smoothstep(MISHAP + 0.02, GONE, t));
    const size = HEART_SIZE * swell * (1 + burst * 1.7);
    uSize.value = size * (0.55 + 0.45 * gathered);
    uGathered.value = gathered;
    uBeat.value = beat;
    uBlush.value = blush;
    uBurst.value = burst;
    this.vapour.scale.copy(BOX).multiplyScalar(size);
    this.vapour.visible = isInSight && t > APPEARS && t < GONE;

    this.halo.color.copy(this.shared.uPotionColor.value);
    this.halo.update((0.3 * heart + 0.55 * beat) * (1 - burst) * presence);
  }
}
