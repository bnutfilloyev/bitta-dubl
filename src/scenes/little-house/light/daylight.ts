import * as THREE from 'three';
import type { Cues } from '../cues';

const TURQUOISE = new THREE.Color(0.4, 0.9, 0.95);
const GOLD = new THREE.Color(1, 0.66, 0.29);
const LAST_RED = new THREE.Color(1, 0.42, 0.15);

/** What the day does to the soft light that was baked before sunrise. */
const DAWN_TINT = new THREE.Color(0.92, 1, 1.1);
const DAY_TINT = new THREE.Color(0.98, 0.95, 0.97);
const DUSK_TINT = new THREE.Color(0.34, 0.5, 0.86);

/** Colour of the light in the window, without its strength. */
export const mixSunHue = (color: THREE.Color, { day, sunset }: Cues) =>
  color.lerpColors(TURQUOISE, GOLD, day).lerp(LAST_RED, sunset);

/** `warmth` is 0..1 from morning to evening. */
export const mixTint = (color: THREE.Color, warmth: number, dusk: number) =>
  color.lerpColors(DAWN_TINT, DAY_TINT, warmth).lerp(DUSK_TINT, dusk);
