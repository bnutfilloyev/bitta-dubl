import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import type { Quality } from '../../../engine/types';
import '../chunks';
import { CHAIRS, sinceStrike } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './cloth-dust.vert.glsl?raw';

/** The dust ages with the scroll, by this much from one strike to the next. */
const AGE_PER_STRIKE = 0.62;

/** The light and the paint knock dust out of the canvas. It drifts off the freshly printed name. */
export class ClothDust extends LightPoints {
  constructor({ chairs }: Layout, { uTime }: SharedUniforms, quality: Quality) {
    const count = Math.round(130 * quality.particles) * CHAIRS;
    const rows = Array.from({ length: count }, (_, i) => {
      const placeOnCloth = [Math.random() * 2 - 1, Math.random(), i % CHAIRS];
      return [...placeOnCloth, Math.random(), Math.random(), Math.random(), Math.random()];
    });
    super(
      interleavedPoints(new Float32Array(rows.flat()), { position: 3, aSeed: 4 }),
      vertexShader,
      {
        uTime,
        uAge: { value: chairs.map(() => 0) },
        uChairCenter: { value: chairs.map(({ back }) => back.center) },
        uChairRight: { value: chairs.map(({ back }) => back.right) },
        uChairFacing: { value: chairs.map(({ back }) => back.facing) },
        uIntensity: { value: 0 },
      },
    );
  }

  update({ t, presence }: Moment) {
    const { uAge, uIntensity } = this.material.uniforms;
    uAge.value = Array.from(
      { length: CHAIRS },
      (_, chair) => sinceStrike(chair, t) * AGE_PER_STRIKE,
    );
    uIntensity.value = presence * 1.1;
  }
}
