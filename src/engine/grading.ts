import { approach, lerp } from './math';
import type { Grade } from './types';

const DEFAULT_GRADE: Grade = {
  saturation: 1.02,
  contrast: 1.06,
  lift: [0, 0, 0],
  gain: [1, 1, 1],
  bloom: 0.9,
  grain: 0.055,
  vignette: 0.55,
};

/** The grade on screen. It drifts softly from one scene to the next. */
export class Grading {
  readonly current = complete({});

  moveTowards(wanted: Partial<Grade>, dt: number) {
    const { current } = this;
    const goal = complete(wanted);
    const share = approach(3, dt);
    for (const key of ['saturation', 'contrast', 'bloom', 'grain', 'vignette'] as const) {
      current[key] = lerp(current[key], goal[key], share);
    }
    for (const key of ['lift', 'gain'] as const) {
      for (const i of [0, 1, 2]) current[key][i] = lerp(current[key][i], goal[key][i], share);
    }
  }
}

const complete = (grade: Partial<Grade>): Grade => {
  const { lift, gain, ...rest } = { ...DEFAULT_GRADE, ...grade };
  return { ...rest, lift: [...lift], gain: [...gain] };
};
