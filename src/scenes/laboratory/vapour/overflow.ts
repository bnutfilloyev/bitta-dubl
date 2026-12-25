import * as THREE from 'three';
import { lerp, smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import { MISHAP } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './overflow.frag.glsl?raw';
import { VapourBox } from './vapour-box';

const STEPS: Record<Quality['tier'], number> = { high: 22, mid: 17, low: 12 };

/** What leaves the flask: a column that feeds the heart, and rivulets down the glass. */
export class Overflow extends VapourBox {
  constructor({ mouth }: Layout, shared: SharedUniforms, tier: Quality['tier']) {
    super(mouth.clone().add(new THREE.Vector3(0, -0.03, 0)), STEPS[tier], fragmentShader, {
      ...shared,
      uMouth: { value: mouth },
      uSpill: { value: 0 },
      uColumn: { value: 0 },
      uColumnTop: { value: 0 },
    });
    this.scale.set(0.6, 0.92, 0.6);
  }

  update({ t, heart, isInSight }: Moment) {
    const { uSpill, uColumn, uColumnTop } = this.material.uniforms;
    uSpill.value = smoothstep(0.455, 0.56, t) * (1 - smoothstep(MISHAP, 0.8, t));
    uColumn.value = smoothstep(0.44, 0.5, t) * (1 - smoothstep(MISHAP - 0.005, 0.75, t));
    // the heart takes over the upper part of the column
    uColumnTop.value = lerp(0.02, 0.5, smoothstep(0.45, 0.55, t)) * lerp(1, 0.62, heart);
    this.visible = isInSight && t > 0.435 && t < 0.8;
  }
}
