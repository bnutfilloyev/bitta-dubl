import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { PipeBubbles } from './pipe-bubbles';
import { PipeFlow } from './pipe-flow';

/** The glass pipe from the flask through the spiral. The potion runs down it drop by drop. */
export class Condenser extends THREE.Group {
  private readonly flow: PipeFlow;
  private readonly bubbles: PipeBubbles;

  constructor(pipe: THREE.Vector3[], shared: SharedUniforms, { tier, particles }: Quality) {
    super();
    const curve = new THREE.CatmullRomCurve3(pipe, false, 'centripetal');
    const segments = tier === 'high' ? 620 : 420;
    const bubbleCount = Math.round(64 * Math.max(0.6, particles));
    this.flow = new PipeFlow(curve, shared, segments);
    this.bubbles = new PipeBubbles(curve, shared, bubbleCount);
    this.add(this.flow, this.bubbles);
  }

  update({ t, time }: Moment) {
    const filled = smoothstep(0.06, 0.44, t);
    this.flow.update(filled, time * 0.35 + t * 26);
    this.bubbles.update(filled, time * 0.021 + t * 1.6);
  }
}
