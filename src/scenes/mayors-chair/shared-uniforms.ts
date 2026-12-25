import type { SceneContext } from '../../engine/types';
import type { Layout } from './layout';
import type { Moment } from './moment';

/** Which of the three live lamps of the set belongs to whom. */
export const LIVE_LAMP = { headlights: 0, spotlight: 1, star: 2 };

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms(
  { uniforms: { uTime, uPower, uWorldToSet } }: SceneContext,
  { impact }: Layout,
) {
  return {
    uTime,
    uPower,
    uWorldToSet,
    /** 0..1 inside the scene */
    uFilmTime: { value: 0 },
    /** where the star hits, in set space */
    uImpact: { value: impact },
    uWaveRadius: { value: 0 },
    uPainted: { value: 0 },
    uBurn: { value: 0 },
    uPointScale: { value: 1 },
  };
}

export function updateSharedUniforms(
  shared: SharedUniforms,
  { t, wave, presence }: Moment,
  pixelRatio: number,
) {
  shared.uFilmTime.value = t;
  shared.uWaveRadius.value = wave.radius;
  shared.uPainted.value = wave.painted;
  shared.uBurn.value = wave.burn * presence;
  // on a coarse screen the smallest points would get lost
  shared.uPointScale.value = pixelRatio < 1.3 ? 1.45 : 1.2;
}
