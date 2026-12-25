import { clamp, plateau, smoothstep } from '../../engine/math';

/** What several parts of the scene follow, all of it 0..1. */
export interface Cues {
  /** the sand gathers into a whirlwind, then the whirlwind packs into the giant */
  gathered: number;
  /** the wind carries the giant away */
  eroded: number;
  /** strength of the wind */
  gust: number;
  /** light in the eyes of the giant */
  eyes: number;
}

export function cuesAt(t: number, time: number): Cues {
  return {
    gathered: clamp((t - 0.225) / 0.36),
    eroded: clamp((t - 0.795) / 0.195),
    gust: windAt(t) * (0.85 + 0.15 * Math.sin(time * 0.9) * Math.sin(time * 0.37 + 1)),
    eyes: plateau(t, 0.61, 0.72, 0.775, 0.82),
  };
}

/** The storm holds its breath while the giant lays down his hand. */
const windAt = (t: number) =>
  clamp(0.25 + 0.75 * smoothstep(0.12, 0.36, t) - 0.45 * plateau(t, 0.56, 0.64, 0.78, 0.84));
