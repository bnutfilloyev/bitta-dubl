import { clamp, lerp, plateau, smoothstep } from '../../engine/math';
import { wakeTiredLamp } from './lamps/tired-lamp';
import { STAR_HITS, waveRadius } from './wave';

interface TaxiCue {
  /** brightness of the lamps, 0..1 */
  sign: number;
  headlights: [left: number, right: number];
  radio: number;
  /** how strongly the headlights dazzle, a little less in the green light */
  glare: number;
}

interface StarCue {
  /** 0..1, how far it has come on its way to the chair */
  place: number;
  head: number;
  trail: number;
  /** 0..1, how strongly it shines on its way. The windows of the taxi mirror it */
  light: number;
  /** the flash when it hits */
  flash: number;
  /** level of the green lamp that follows the star and stays in the chair */
  lamp: number;
}

interface WaveCue {
  /** in metres from the place where the star hits */
  radius: number;
  /** 0..1, how green the set is where the wave has passed */
  painted: number;
  /** brightness of the burning edge */
  burn: number;
  sparks: number;
}

interface ChairCue {
  /** 0..1, how high it floats */
  lift: number;
  /** 1 = it stands sideways, 0 = it faces us */
  turnedAway: number;
  /** the green fire in the seams: how far from the crest, in metres, and how bright */
  fire: { radius: number; level: number };
}

export interface Cues {
  taxi: TaxiCue;
  star: StarCue;
  wave: WaveCue;
  chair: ChairCue;
  /** the lights of the city and the lamps on the walls */
  city: number;
  /** sparks along the wires */
  wires: number;
  shortCircuit: number;
  /** 0..1, how hard the telephones ring */
  ringing: number;
  /** the spotlight on the chair, and how clearly its beam stands in the air */
  spotlight: number;
  spotlightBeam: number;
  /** the paper is in the air between these two heights, 0 = ground, 1 = where it starts to fall */
  confetti: { bottom: number; top: number };
  /** the lamp of the film crew at the edge of the set */
  workLamp: number;
  /** 0..1, how far the side with the caption steps back */
  captionShade: number;
}

/**
 * The whole story as a function of the scroll position, so that it runs backwards as well. `time`
 * only makes things flicker and swing.
 */
export function cuesAt(t: number, time: number): Cues {
  // at the end the night calms down
  const calm = smoothstep(0.85, 1, t);
  const struck = smoothstep(STAR_HITS - 0.004, STAR_HITS + 0.012, t);
  const fire = {
    radius: 2.7 * smoothstep(STAR_HITS - 0.002, STAR_HITS + 0.034, t),
    level: smoothstep(STAR_HITS - 0.002, STAR_HITS + 0.008, t) * (1 - smoothstep(0.455, 0.535, t)),
  };
  const spotlight = plateau(t, 0.5, 0.58, 0.88, 1.06) * wakeTiredLamp(t, 0.495, 0.555, time, 21);
  return {
    taxi: taxiAt(t, time),
    star: starAt(t, time, Math.max(fire.level * 1.25, struck * lerp(0.36, 0.2, calm))),
    wave: {
      radius: waveRadius(t),
      painted: struck * lerp(1, 0.55, calm),
      burn: struck * lerp(1, 0.5, smoothstep(0.45, 0.6, t)) * (1 - smoothstep(0.6, 0.69, t)),
      sparks: 0.9 * plateau(t, STAR_HITS, STAR_HITS + 0.01, 0.72, 0.84),
    },
    chair: {
      lift: plateau(t, 0.47, 0.6, 0.86, 0.985),
      turnedAway: 1 - smoothstep(0.475, 0.665, t),
      fire,
    },
    city: smoothstep(STAR_HITS, STAR_HITS + 0.01, t),
    wires: plateau(t, STAR_HITS, STAR_HITS + 0.02, 0.84, 1.12),
    shortCircuit: plateau(t, 0.47, 0.5, 0.7, 0.8),
    ringing: plateau(t, 0.465, 0.49, 0.82, 0.9) * (isBellPausing(time) ? 0.12 : 1),
    spotlight,
    spotlightBeam: spotlight * lerp(0.68, 1.05, smoothstep(0.77, 0.9, t)),
    confetti: {
      bottom: 1.08 * (1 - smoothstep(0.455, 0.6, t)),
      top: 1.1 - 1.16 * calm,
    },
    workLamp: Math.max(1 - smoothstep(0.06, 0.2, t), smoothstep(0.86, 0.97, t)),
    captionShade: 0.34 * plateau(t, 0.36, 0.44, 0.6, 0.68),
  };
}

function taxiAt(t: number, time: number): TaxiCue {
  const tremble = 0.88 + 0.12 * Math.sin(time * 5.3) * Math.sin(time * 2.1);
  return {
    sign: wakeTiredLamp(t, 0.14, 0.22, time, 1),
    headlights: [wakeTiredLamp(t, 0.19, 0.27, time, 5), wakeTiredLamp(t, 0.23, 0.33, time, 9)],
    radio: smoothstep(0.16, 0.24, t) * tremble,
    glare: 1 - 0.1 * smoothstep(0.42, 0.5, t),
  };
}

/** `chairLight` is the green light that stays when the star is gone. */
function starAt(t: number, time: number, chairLight: number): StarCue {
  const flight = clamp((t - 0.325) / (STAR_HITS - 0.325));
  const appears = smoothstep(0.325, 0.345, t);
  const light = appears * (1 - smoothstep(STAR_HITS, STAR_HITS + 0.02, t));
  const flash =
    smoothstep(STAR_HITS - 0.008, STAR_HITS, t) * (1 - smoothstep(STAR_HITS, STAR_HITS + 0.022, t));
  const twinkle = 0.9 + 0.1 * Math.sin(time * 60);
  return {
    // it falls faster and faster
    place: flight * flight * 0.35 + flight * 0.65,
    head: appears * (1 - smoothstep(STAR_HITS, STAR_HITS + 0.015, t)) * twinkle,
    trail: appears * (1 - smoothstep(STAR_HITS, 0.455, t)),
    light,
    flash,
    lamp: Math.max(light * 1.6, flash * 2.4, chairLight),
  };
}

const isBellPausing = (time: number) => Math.sin(time * 3.6) <= -0.35;
