import { clamp, lerp, plateau, smoothstep } from '../../engine/math';

/** When the experiment goes wrong, 0..1 inside the scene. */
export const MISHAP = 0.72;

export interface Cues {
  /** 0..1, the potion climbs in the flask and gets brighter */
  rise: number;
  /** level of the light in the potion, swells slowly around 0.9 */
  breath: number;
  /** 0..1, the potion boils and starts to smoke */
  boil: number;
  /** 0..1, the vapour has gathered into a heart */
  heart: number;
  /** strength of the heartbeat, 0 between two beats and while there is no heart */
  beat: number;
  /** size of the heart, 1 between two beats */
  swell: number;
  /** 0..1, the green heart blushes from inside */
  blush: number;
  /** 0..1, the lamps tremble because something is about to happen */
  unease: number;
  /** 1 at the mishap, almost gone a moment later */
  flash: number;
  /** 0 = everything is green, 1 = pink */
  pink: number;
  /** 0..1, the heart flies apart */
  burst: number;
  /** how far from the flask the wave of pink has come, in metres */
  wave: number;
  /** level of the lamps of the room, 1 = as baked */
  lamps: number;
}

export function cuesAt(t: number, time: number): Cues {
  const heart = smoothstep(0.52, 0.645, t);
  const beat = heartbeat(time) * heart;
  const unease = plateau(t, 0.665, 0.705, 0.735, 0.76);
  const flash = flashAt(t);
  const pink = smoothstep(MISHAP - 0.012, MISHAP + 0.009, t);
  const flicker = 1 - unease * 0.5 * smoothstep(0.45, 0.85, Math.sin(time * 9));
  return {
    rise: smoothstep(0, 0.45, t),
    breath: 0.86 + 0.14 * Math.sin(time * 1.25) + 0.07 * Math.sin(time * 3.1),
    boil: smoothstep(0.4, 0.53, t),
    heart,
    beat,
    swell: 1 + 0.11 * beat,
    blush: smoothstep(0.6, 0.715, t),
    unease,
    flash,
    pink,
    burst: smoothstep(MISHAP, MISHAP + 0.055, t),
    wave: 11.5 * (1 - (1 - clamp((t - MISHAP) / 0.15)) ** 1.6),
    lamps: flicker * (1 + flash * 0.45) * lerp(1, 1.08, pink),
  };
}

/** Two strokes, the second one weaker. */
function heartbeat(time: number) {
  const phase = time * 6.6;
  const stroke = (angle: number, sharpness: number) => Math.max(0, Math.sin(angle)) ** sharpness;
  return stroke(phase, 6) + 0.55 * stroke(phase - 1.15, 8);
}

function flashAt(t: number) {
  const since = t - MISHAP;
  return since < 0 ? Math.exp(-((since / 0.005) ** 2)) : Math.exp(-since / 0.013);
}
