import { lerp, smoothstep } from './math';

/** After the blinks, as a share of the time a lamp takes to strike. */
const LAMP_IS_ON = 0.25;

/** Two blinks, then the light comes up. Never a strobe. */
export function strikeLamp(progress: number) {
  if (progress <= 0) return 0;
  if (progress >= LAMP_IS_ON) return lerp(0.35, 1, smoothstep(LAMP_IS_ON, 1, progress));
  const lit = (progress > 0.07 && progress < 0.11) || progress > 0.18;
  return lit ? 0.35 : 0.1;
}
