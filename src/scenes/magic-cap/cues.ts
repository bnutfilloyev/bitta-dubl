import { plateau, smoothstep } from '../../engine/math';

/** In metres. The room ends 7.7 from the cap, and the smoke holds the wave back by up to 1.4. */
const FULL_RADIUS = 11;

interface Cues {
  /** 0..1, how far the cap has risen from the table */
  lift: number;
  /** how far the wave that hides the room has come, in metres from the cap */
  vanishRadius: number;
  /** 0..1, how bright the shaft of sunlight is */
  sun: number;
}

/** `worn` is 0..1, how far the visitor has the cap on. Everything else follows the scroll. */
export function cuesAt(t: number, worn: number): Cues {
  const lift = Math.max(plateau(t, 0.5, 0.7, 0.9, 1), worn * 0.8);
  const vanished = Math.max(plateau(t, 0.62, 0.86, 0.93, 1), smoothstep(0.15, 1, worn));
  return {
    lift,
    vanishRadius: vanished * FULL_RADIUS,
    sun: (1 - 0.35 * lift) * (1 - smoothstep(0.76, 0.88, t)),
  };
}
