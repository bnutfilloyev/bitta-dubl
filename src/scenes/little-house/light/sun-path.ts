import type * as THREE from 'three';
import { clamp } from '../../../engine/math';

/**
 * Where the middle of the shaft meets the floor: place in the scene, metres to the right and
 * metres into the set. The camera's KeyframeTrack would bring the sun to a stop at both ends.
 */
const KEYS = [
  [0, 0.8, 4.55],
  [0.24, 0.16, 4.8],
  [0.42, -0.72, 5.0],
  [0.57, -1.42, 5.1],
  [0.74, -1.86, 5.2],
  [0.85, -2.1, 5.24],
  [1, -2.2, 5.25],
];

/** Speed at each key: that of the straight line between its neighbours. */
const SPEEDS = KEYS.map((key, i) => {
  const before = KEYS[Math.max(i - 1, 0)];
  const after = KEYS[Math.min(i + 1, KEYS.length - 1)];
  return key.map((_, column) => (after[column] - before[column]) / (after[0] - before[0]));
});

/** Middle of the light on the floor at a place in the scene, in set space. */
export function sunSpotAt(t: number, spot: THREE.Vector3) {
  const next = Math.max(
    1,
    KEYS.findIndex(([at]) => at >= t),
  );
  const from = KEYS[next - 1];
  const to = KEYS[next];
  const span = to[0] - from[0];
  const u = clamp((t - from[0]) / span);
  const u2 = u * u;
  const u3 = u2 * u;
  const valueOf = (column: number) =>
    (2 * u3 - 3 * u2 + 1) * from[column] +
    (u3 - 2 * u2 + u) * span * SPEEDS[next - 1][column] +
    (-2 * u3 + 3 * u2) * to[column] +
    (u3 - u2) * span * SPEEDS[next][column];
  return spot.set(valueOf(1), 0, -valueOf(2));
}
