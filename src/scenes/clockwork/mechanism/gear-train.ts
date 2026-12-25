import { MathUtils } from 'three';

/** A toothed wheel, seen from inside the tower: x to the right, y up, angles counter-clockwise. */
export interface Gear {
  center: [x: number, y: number];
  teeth: number;
  /** pitch diameter divided by the number of teeth, in metres */
  module: number;
  /** direction of the first tooth at rest, in radians */
  phase: number;
  /** turns per turn of the minute hand, negative = the other way round */
  rate: number;
}

/** The gear that is driven by another one and stands beside it, in a direction given in degrees. */
function drivenBy(driver: Gear, teeth: number, direction: number): Gear {
  const angle = MathUtils.degToRad(direction);
  const distance = ((driver.teeth + teeth) * driver.module) / 2;
  return {
    center: [
      driver.center[0] + distance * Math.cos(angle),
      driver.center[1] + distance * Math.sin(angle),
    ],
    teeth,
    module: driver.module,
    // where the two gears touch, a tooth of one stands in a gap of the other
    phase: angle + Math.PI + (driver.teeth * (angle - driver.phase) - Math.PI) / teeth,
    rate: (-driver.rate * driver.teeth) / teeth,
  };
}

/** Another gear on the same arbor, so it turns just as fast. */
const onArborOf = (gear: Gear, teeth: number, module: number, phase: number): Gear => ({
  ...gear,
  teeth,
  module,
  phase,
});

// the same train as in blender/clockwork/train.py
const minutePinion: Gear = { center: [0, 4.2], teeth: 18, module: 0.06, phase: 0, rate: 1 };
const motionWheel = drivenBy(onArborOf(minutePinion, 12, 0.025, 0), 36, 160);

const rightWheel = drivenBy(minutePinion, 36, -35);
const rightPinion = onArborOf(rightWheel, 14, 0.08, 0.1);
const greatWheel = drivenBy(rightPinion, 56, -10);
const upperWheel = drivenBy(greatWheel, 24, 74);

const leftWheel = drivenBy(minutePinion, 30, 200);
const leftPinion = onArborOf(leftWheel, 12, 0.07, 0.2);
const thirdWheel = drivenBy(leftPinion, 32, 150);
const escapeWheel = onArborOf(thirdWheel, 20, 0.067, 0);
const lowerWheel = drivenBy(thirdWheel, 44, 215);

export const GEARS = {
  minutePinion,
  motionWheel,
  rightWheel,
  rightPinion,
  greatWheel,
  upperWheel,
  leftWheel,
  leftPinion,
  thirdWheel,
  escapeWheel,
  lowerWheel,
};
