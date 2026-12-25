import { lerp, smoothstep } from '../../../engine/math';
import type { Vec3 } from '../../../engine/types';
import { BORN, HAND_EDGE_ON, LEANING, RISEN, type ArmPose, type Pose } from './poses';

/** 0..1, from upright to bent down over the village. */
export const leanAt = (t: number) => smoothstep(0.595, 0.745, t);

/** The story follows t alone, only the breath of the giant follows the time. */
export function poseAt(t: number, time: number): Pose {
  const rise = smoothstep(0.34, 0.6, t);
  const lean = leanAt(t);
  const reach = smoothstep(0.6, 0.742, t);
  const pose = {
    hip: mix(mix(BORN.hip, RISEN.hip, rise), LEANING.hip, lean),
    chest: mix(mix(BORN.chest, RISEN.chest, rise), LEANING.chest, lean),
    head: mix(mix(BORN.head, RISEN.head, rise), LEANING.head, lean),
    left: layDown(mixArm(BORN.left, RISEN.left, rise), reach),
    right: mixArm(mixArm(BORN.right, RISEN.right, rise), LEANING.right, lean),
  };
  breathe(pose, time, rise, reach);
  return pose;
}

/** The left hand comes down in an arc and turns from palm to us to palm up. */
function layDown(raised: ArmPose, reach: number): ArmPose {
  const hand = mixArm(raised, LEANING.left, reach);
  const arc = Math.sin(reach * Math.PI);
  hand.wrist[0] += arc * 0.85;
  hand.wrist[1] -= arc * 0.45;
  hand.wrist[2] += arc * 0.4;

  const firstHalf = smoothstep(0, 0.52, reach);
  const secondHalf = smoothstep(0.48, 1, reach);
  const turnOver = (direction: 'fingers' | 'palm') =>
    mix(
      mix(raised[direction], HAND_EDGE_ON[direction], firstHalf),
      LEANING.left[direction],
      secondHalf,
    );
  return { ...hand, fingers: turnOver('fingers'), palm: turnOver('palm') };
}

function breathe(
  { hip, chest, head, left, right }: Pose,
  time: number,
  rise: number,
  reach: number,
) {
  const breath = Math.sin(time * 0.85);
  const sway = Math.sin(time * 0.53 + 1.2);
  hip[0] += sway * 0.5 * rise;
  chest[0] += breath * 1.1 * rise;
  head[0] += Math.sin(time * 0.61) * 1.8 * rise;
  head[1] += sway * 2.2 * rise;
  left.wrist[2] += breath * 0.03 * (1 - reach);
  left.curl += Math.sin(time * 0.7) * 3 * (1 - 0.5 * reach);
  right.curl += sway * 2;
}

const mix = (a: Vec3, b: Vec3, share: number): Vec3 => [
  lerp(a[0], b[0], share),
  lerp(a[1], b[1], share),
  lerp(a[2], b[2], share),
];

const mixArm = (a: ArmPose, b: ArmPose, share: number): ArmPose => ({
  wrist: mix(a.wrist, b.wrist, share),
  fingers: mix(a.fingers, b.fingers, share),
  palm: mix(a.palm, b.palm, share),
  elbow: mix(a.elbow, b.elbow, share),
  curl: lerp(a.curl, b.curl, share),
});
