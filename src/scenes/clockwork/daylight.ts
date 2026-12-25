import * as THREE from 'three';
import { lerp, plateau, smoothstep } from '../../engine/math';

export const COLD_LIGHT = new THREE.Color('#bfe6ff');
/** The plane behind the dial in which the sun moves. */
const SUN_Z = -16;

export interface Daylight {
  /** 0..1, brightness of the cold day */
  day: number;
  /** 0..1, evening falls while the lanterns are being lit */
  dusk: number;
  /** 0..1, how far the cold light has turned to gold */
  gold: number;
}

export function daylightAt(t: number): Daylight {
  const dusk = plateau(t, 0.44, 0.66, 0.83, 0.9);
  return {
    day: lerp(1, 0.22, dusk) * smoothstep(-0.05, 0.12, t),
    dusk,
    gold: smoothstep(0.84, 0.925, t),
  };
}

/** The gold starts at the sun and spreads. This is how far it has come on the glass, in metres. */
export const goldOnDial = (t: number) => 5.2 * smoothstep(0.838, 0.905, t);

/** The same in the room, measured from the middle of the dial. */
export const goldInRoom = (t: number) => 21 * smoothstep(0.845, 0.945, t);

/** The sun stands low behind the dial and sinks during the scene. */
export const placeSun = (sun: THREE.Vector3, t: number) =>
  sun.set(lerp(0.9, -1.6, t), lerp(6.5, 5.6, smoothstep(0, 0.95, t)), SUN_Z);

/** Cold daylight that ends in `goldColor`. Both carry their intensity. */
export const mixSunlight = (
  color: THREE.Color,
  { day, gold }: Daylight,
  coldLevel: number,
  goldColor: THREE.Color,
) =>
  color
    .copy(COLD_LIGHT)
    .multiplyScalar(coldLevel * day)
    .lerp(goldColor, gold);
