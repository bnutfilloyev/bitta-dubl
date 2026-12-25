import { lerp, smoothstep } from '../../../engine/math';
import { GEARS } from './gear-train';

/** Ten o'clock when the scene starts, noon at t = 0.92. */
const MINUTE_HAND_TURNS = 2 / 0.92;

/** Every swing of the pendulum, to the left or to the right, lets half a tooth pass. */
const SWINGS_PER_TURN = 2 * GEARS.escapeWheel.teeth * GEARS.escapeWheel.rate;

export interface Movement {
  /** how far the minute hand has turned since the start, in radians */
  turn: number;
  /** angle of the pendulum, in radians */
  swing: number;
  /** height of the weights, in metres from where they were baked */
  weights: number;
}

/** Scroll is the mainspring: the clock follows `t` and runs backwards with it. */
export function movementAt(t: number, time: number): Movement {
  const swings = SWINGS_PER_TURN * MINUTE_HAND_TURNS * t;
  const finished = Math.floor(swings);
  const tick = finished + smoothstep(0.3, 0.7, swings - finished);
  // a share of even motion, so that the wheels never stand still while the page scrolls
  const turns = lerp(tick, swings, 0.3) / SWINGS_PER_TURN;
  return {
    turn: turns * Math.PI * 2,
    // the second part is a tremble that stays when the scroll stops
    swing: 0.082 * Math.cos(Math.PI * swings) + 0.0012 * Math.sin(time * 1.7),
    weights: 0.42 - 0.95 * t,
  };
}
