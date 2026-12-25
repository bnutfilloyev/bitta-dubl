import { clamp } from '../../engine/math';

/** The moment at which the star hits the chair. A wave of green paint leaves from there. */
export const STAR_HITS = 0.42;

/** In metres. The wave has covered the whole set by then. */
const FULL_RADIUS = 13.5;
const DURATION = 0.25;
/** 1 = even speed, more = the wave runs out slowly */
const SLOWDOWN = 1.2;

/** How far the wave has come, in metres. */
export const waveRadius = (t: number) =>
  FULL_RADIUS * (1 - (1 - clamp((t - STAR_HITS) / DURATION)) ** SLOWDOWN);

/** The moment at which the wave reaches something that is so many metres away. */
export const reachedAt = (metres: number) =>
  STAR_HITS + DURATION * (1 - (1 - clamp(metres / FULL_RADIUS)) ** (1 / SLOWDOWN));

/** `reachedAt` for shaders. */
export const waveShader = `
float reachedAt(float metres) {
  float wayLeft = max(1.0 - metres / ${FULL_RADIUS.toFixed(2)}, 0.0);
  return ${STAR_HITS.toFixed(3)}
    + ${DURATION.toFixed(3)} * (1.0 - pow(wayLeft, ${(1 / SLOWDOWN).toFixed(6)}));
}
`;
