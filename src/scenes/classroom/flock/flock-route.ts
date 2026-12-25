import * as THREE from 'three';
import { clamp } from '../../../engine/math';
import { fromBlender } from '../../../engine/ring';
import type { Vec3 } from '../../../engine/types';
import { hermite } from '../curves';

/** Through the windows, along the blackboard, round the desks, past the camera. In Blender axes. */
const WAY: Vec3[] = [
  [-9.2, 8.2, 3.4],
  [-7, 8.7, 2.75],
  [-5.1, 8.85, 2.5],
  [-2.8, 8.9, 2.75],
  [-0.5, 8.95, 2.85],
  [1.7, 8.4, 2.55],
  [2.95, 7, 2.05],
  [3, 5.4, 1.65],
  [2.55, 4, 1.45],
  [2.85, 2.6, 1.55],
  [4, 1.55, 1.75],
  [5.8, 1, 1.95],
  [8, 1, 2.15],
  [10.6, 1.7, 2.5],
  [13.6, 3, 3],
];
const STEPS = 420;

/** How far the first plane has come at a moment of the scene, as a share of the way. */
const PACE = [
  [0.735, 0],
  [0.8, 0.3],
  [0.86, 0.54],
  [0.92, 0.77],
  [1, 1.04],
];

const SPEEDS = PACE.map((_, i) => {
  const [t0, share0] = PACE[Math.max(0, i - 1)];
  const [t1, share1] = PACE[Math.min(PACE.length - 1, i + 1)];
  return (share1 - share0) / (t1 - t0);
});

export function leaderAt(t: number) {
  const next = PACE.findIndex(([keyT]) => t <= keyT);
  if (next === 0) return 0;
  const [t0, share0] = PACE[next - 1];
  const [t1, share1] = PACE[next];
  const width = t1 - t0;
  return hermite(share0, share1, width * SPEEDS[next - 1], width * SPEEDS[next], (t - t0) / width);
}

/** The middle of the flock on its way through the room. */
export class FlockRoute {
  private readonly points = new THREE.CatmullRomCurve3(
    WAY.map(fromBlender),
    false,
    'centripetal',
  ).getSpacedPoints(STEPS);

  /**
   * Writes place and direction at a share of the way, 0..1, and returns how sharply the way bends
   * there: the bank of a plane in radians.
   */
  follow(share: number, place: THREE.Vector3, direction: THREE.Vector3) {
    const { points } = this;
    const step = Math.floor(share * STEPS);
    const [here, next] = [points[step], points[step + 1]];
    const behind = points[Math.max(0, step - 4)];
    const ahead = points[Math.min(STEPS, step + 5)];
    place.lerpVectors(here, next, share * STEPS - step);
    direction.subVectors(ahead, behind).normalize();
    const bend =
      (here.z - behind.z) * (ahead.x - next.x) - (here.x - behind.x) * (ahead.z - next.z);
    return clamp(bend * 9, -1.05, 1.05);
  }
}
