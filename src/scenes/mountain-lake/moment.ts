import type { Frame, SceneContext } from '../../engine/types';
import { cuesAt, type Cues } from './cues';
import { windAt, type Wind } from './wind/wind';

export interface Moment extends Frame, Cues {
  /** level of the lamps of the set before the dusk dims them, 1 = as baked */
  power: number;
  isUpright: boolean;
  wind: Wind;
  /** the clock of everything the wind moves */
  windTime: number;
  /** 0..1, grows on the dark rail behind this set, with the distance and as its lamps go out */
  gap: number;
}

export function momentOf(frame: Frame, { quality, uniforms, camera }: SceneContext): Moment {
  const { t, time, presence } = frame;
  const isUpright = camera.aspect < 1;
  const windTime = quality.reducedMotion ? time * 0.25 : time;
  return {
    ...frame,
    ...cuesAt(t),
    power: uniforms.uPower.value,
    isUpright,
    wind: windAt(t, windTime, isUpright),
    windTime,
    gap: t < 1 ? 0 : 1 - presence,
  };
}
