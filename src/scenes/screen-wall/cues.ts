import { lerp, plateau, smoothstep } from '../../engine/math';

export interface Cues {
  /** 0..1, level of the headlights */
  headlights: number;
  /** 0..1, level of the taxi sign on the roof */
  sign: number;
  /** 1, and less while the lamps in the sign flicker */
  signFlicker: number;
  /** 0..1, how far the wall goes dark while the headlights strike */
  brownout: number;
  /** 0..1, all screens step up together and become one picture */
  onePicture: number;
  /** 0..1, the night drive: the street on the wall, light trails around the car */
  drive: number;
  /** direction of the car on the turntable, in degrees */
  heading: number;
}

export const driveAt = (t: number) => plateau(t, 0.695, 0.745, 0.845, 0.895);

export function cuesAt(t: number): Cues {
  return {
    headlights: strikeAt(t),
    sign: smoothstep(0.405, 0.43, t),
    signFlicker: t > 0.43 && t < 0.436 ? 0.4 : 1,
    brownout: 0.62 * plateau(t, 0.383, 0.393, 0.404, 0.432),
    onePicture: plateau(t, 0.55, 0.6, 0.69, 0.725),
    drive: driveAt(t),
    heading: lerp(-62, -103, lerp(t, smoothstep(0, 1, t), 0.7)),
  };
}

/** The headlights flash twice before they burn. */
function strikeAt(t: number) {
  if (t < 0.385) return 0;
  if (t < 0.393) return 0.55;
  if (t < 0.402) return 0.04;
  if (t < 0.412) return 0.95;
  if (t < 0.42) return 0.22;
  return lerp(0.55, 1, smoothstep(0.42, 0.45, t));
}
