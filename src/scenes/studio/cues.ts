import { clamp, lerp, plateau, smoothstep } from '../../engine/math';
import { BEHIND_GLASS } from './fire/ember-path';

/** Where in the scene each tube strikes, 0..1. */
const STRIKES = [0.22, 0.34, 0.46, 0.58];
const STRIKE_LENGTH = 0.06;

/** What one monitor does at a moment. */
interface TubeCue {
  /** 0..1, from the first spark to a steady picture */
  strike: number;
  /** how far the picture has played; every picture reads it its own way */
  story: number;
  /** brightness of the picture */
  picture: number;
  /** light on the room, about 1 when the tube is steady */
  light: number;
  /** strength of the halo in front of the glass */
  halo: number;
}

export interface Cues {
  /** heartbeat, chalk line, forest, fire */
  tubes: TubeCue[];
  /** 0..1, level of the moonlight and the lamps of the room */
  room: number;
  /** 0 = the last tube flashes white, 1 = it shows fire */
  ignition: number;
  /** 0..1, how far the flames have come out of the glass */
  escape: number;
  /** light of the fire, trembles around 0.82 */
  flicker: number;
  /** light of the flames in front of the glass */
  flames: number;
  /** light of the embers in the air */
  emberLight: number;
  /** the river of embers reaches from tail to head, as places on its way */
  river: { tail: number; head: number };
  /** 0..1, sparks right in front of the lens */
  sparks: number;
  /** 0..1, the hot draught that lifts the pages */
  draught: number;
  /** the handwriting starts to glow: how far up the pages, and how bright */
  burn: { front: number; level: number };
}

const bell = (x: number, center: number, width: number) => Math.exp(-(((x - center) / width) ** 2));

export function cuesAt(t: number, time: number): Cues {
  const escape = plateau(t, 0.655, 0.745, 0.93, 1);
  const ignition = smoothstep(0.45, 0.95, strikeOf(3, t));
  const flicker =
    0.82 +
    0.1 * Math.sin(time * 11.3) +
    0.08 * Math.sin(time * 17.9 + 1) +
    0.06 * Math.sin(time * 29.1 + 2);
  const leaving = smoothstep(0.945, 1, t);
  const shimmer = 0.85 + 0.15 * Math.sin(time * 5.3) * Math.sin(time * 3.1);
  return {
    tubes: [...sideTubes(t, time, escape), fireTube(t, ignition, escape, flicker)],
    room: moonlight(t) * mains(t),
    ignition,
    escape,
    flicker,
    flames: escape * (flicker + 0.1 * Math.sin(time * 7.1)),
    emberLight: smoothstep(0.67, 0.74, t) * shimmer,
    river: {
      // the whole river shows while its tail is behind the glass
      tail: lerp(BEHIND_GLASS, 0.3, leaving),
      head: smoothstep(0.665, 0.93, t) * 1.08,
    },
    sparks: smoothstep(0.72, 0.84, t),
    draught: plateau(t, 0.67, 0.78, 0.945, 1),
    burn: {
      front: smoothstep(0.685, 0.82, t),
      level: plateau(t, 0.682, 0.7, 0.9, 0.99),
    },
  };
}

const strikeOf = (tube: number, t: number) => clamp((t - STRIKES[tube]) / STRIKE_LENGTH);

/** Heartbeat, chalk line and forest. They fall back when the fire breaks out. */
function sideTubes(t: number, time: number, escape: number): TubeCue[] {
  const pulse = 1 - 0.6 * smoothstep(0.33, 0.42, t);
  const heartbeat = 0.72 + 0.5 * pulse * Math.max(0, Math.sin(time * 3.04)) ** 12;
  const drawn = smoothstep(0.375, 0.56, t);
  // the same swing as the flashlight in monitors/picture-forest.glsl
  const torch = 0.75 + 0.35 * Math.sin((time * 0.33 + t * 9.6) * 1.27 + 0.6);
  const picture = 1 - 0.4 * escape;
  return [
    { story: pulse, level: heartbeat },
    { story: drawn, level: 0.55 + 0.45 * drawn },
    { story: t * 3, level: torch },
  ].map(({ story, level }, i) => {
    const strike = strikeOf(i, t);
    const light = strikeLight(strike) * level * picture;
    return { strike, story, picture, light, halo: light };
  });
}

function fireTube(t: number, ignition: number, escape: number, flicker: number): TubeCue {
  const strike = strikeOf(3, t);
  const blaze = smoothstep(0.59, 0.69, t);
  const light = strikeLight(strike) * flicker * (0.62 + 0.38 * blaze);
  return {
    strike,
    story: Math.max(blaze * 0.8, escape),
    picture: 1,
    light,
    halo: light * ignition * (1 + 0.8 * escape),
  };
}

/** A cold tube flashes before its picture settles. */
function strikeLight(strike: number) {
  const flash = strike > 0 && strike < 1 ? 0.9 * bell(strike, 0.3, 0.22) : 0;
  return smoothstep(0.1, 0.7, strike) + flash;
}

/** The moon goes down while the tubes come up, so that the fire ends as the only key light. */
function moonlight(t: number) {
  const evening = lerp(1, 0.52, smoothstep(0.26, 0.6, t));
  const beforeFire = lerp(evening, 0.16, smoothstep(0.62, 0.74, t));
  return beforeFire + 0.3 * smoothstep(0.9, 1, t);
}

/** Every strike pulls the other lamps down for a moment. */
function mains(t: number) {
  const dips = STRIKES.map((start) => bell(t, start + 0.008, 0.01));
  return 1 - 0.22 * Math.max(...dips);
}
