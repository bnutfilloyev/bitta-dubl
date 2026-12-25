import { clamp } from '../../../engine/math';

/** Slow enough never to be a strobe. */
const FLICKERS_PER_SECOND = 3.5;

/**
 * Brightness of an old lamp that wakes up between two moments of the scene. At first it is mostly
 * off, then it goes out more and more rarely. `seed` lets every lamp flicker in its own way.
 */
export function wakeTiredLamp(t: number, from: number, to: number, time: number, seed: number) {
  const progress = clamp((t - from) / (to - from));
  if (progress <= 0 || progress >= 1) return progress;
  const isLit = randomAt(Math.floor(time * FLICKERS_PER_SECOND) + seed) < 0.25 + progress * 0.7;
  return isLit ? 0.55 + 0.45 * progress : 0.06;
}

function randomAt(step: number) {
  const value = Math.sin(step * 127.1) * 43758.5453;
  return value - Math.floor(value);
}
