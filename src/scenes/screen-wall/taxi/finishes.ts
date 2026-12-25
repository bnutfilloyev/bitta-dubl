import type { Vec3 } from '../../../engine/types';

/** Lamps of the car whose light changes during the scene. */
export type CarLamp = 'headlight' | 'sign' | 'tailLight';

/** How a surface of the car looks. */
export interface Finish {
  /** left out for the parts that bring baked light */
  color?: Vec3;
  lamp?: CarLamp;
  /** share of the light that is mirrored head-on, 0..1 */
  reflectance: number;
  /** strength of the whole reflection */
  gloss: number;
  /** how blurred the screens are in the reflection, as a mip level */
  blur: number;
  /** glass only */
  opacity?: number;
  /** Car paint. Seen from behind it is the dark inside of the sheet metal. */
  isPaint?: boolean;
  isInWheelArch?: boolean;
}

const SMOOTH = { reflectance: 0.045, gloss: 1, blur: 1.2 };
const PRINTED = { ...SMOOTH, gloss: 0.5 };
const PAINT = { reflectance: 0.068, gloss: 1.8, blur: 0.7, isPaint: true };
const RUBBER = {
  color: [0.014, 0.014, 0.015],
  reflectance: 0.03,
  gloss: 0.35,
  blur: 3,
  isInWheelArch: true,
} satisfies Finish;

/** By the name of the baked part, or of the material in scene.glb for all others. */
export const FINISHES: Record<string, Finish> = {
  dyn_body: PAINT,
  dyn_cab: PAINT,
  dyn_trim: { reflectance: 0.04, gloss: 0.8, blur: 2.2 },

  carglass: { reflectance: 0.055, gloss: 1.35, blur: 0.8, opacity: 0.8 },
  carchrome: { color: [0.05, 0.05, 0.053], reflectance: 0.62, gloss: 1.05, blur: 1.1 },
  lampglass: { reflectance: 0.05, gloss: 1.1, blur: 0.8, opacity: 0.1 },
  headlens: { ...SMOOTH, color: [0.3, 0.28, 0.25], lamp: 'headlight' },
  taillens: { ...SMOOTH, color: [0.16, 0.006, 0.004], lamp: 'tailLight' },
  signlens: { ...SMOOTH, color: [0.8, 0.79, 0.76], lamp: 'sign', gloss: 0.6 },

  // number plate and roof sign
  ck_black: { ...SMOOTH, color: [0.012, 0.012, 0.013], gloss: 0.8 },
  ck_white: { ...SMOOTH, color: [0.8, 0.8, 0.78], gloss: 0.6 },
  ck_red: { ...PRINTED, color: [0.56, 0.012, 0.014] },
  ck_blue: { ...PRINTED, color: [0.012, 0.11, 0.48] },
  ck_green: { ...PRINTED, color: [0.014, 0.3, 0.06] },
  ck_orange: { ...SMOOTH, color: [0.8, 0.2, 0.012], gloss: 0.8 },

  // wheels
  rubber: RUBBER,
  cartrim: RUBBER,
  hubblue: {
    color: [0.012, 0.17, 0.56],
    reflectance: 0.06,
    gloss: 0.9,
    blur: 1.6,
    isInWheelArch: true,
  },
};

/** Closes the car from below. */
export const UNDERSIDE: Finish = {
  color: [0.0215, 0.0215, 0.025],
  reflectance: 0,
  gloss: 0,
  blur: 3,
};
