import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../../engine/math';
import type { ScarfPose } from './center-line';

/** From the tree past the truck, close to the lens, and over the dark rail to the next set. */
const PATH = new THREE.CatmullRomCurve3(
  [
    [0, 0, 0],
    [0.85, 0.24, 0.5],
    [2.0, 0.52, 1.75],
    [3.3, 0.6, 3.5],
    [5.1, 0.42, 5.1],
    [7.7, 0.46, 6.2],
    [12, 0.95, 6.4],
    [16.6, 2.0, 6.6],
    [21, 4.6, 6.6],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false,
  'centripetal',
);

/**
 * How far the scarf has flown on its path, 0..1. In the gap between two sets `t` stays 1 and the
 * flight goes on with `gap`, 0..1.
 */
export function flownAt(t: number, gap: number, isUpright: boolean) {
  // it leaves the tree at 0.806 and would come to rest at 1.3: it is still fast when the scene ends
  const share = clamp((t - 0.806) / 0.494);
  const inScene = (1 - (1 - share) ** 2) * smoothstep(0, 0.16, share);
  // the scene covers 63 % of the path, the gap the rest
  const flown = inScene + 0.367 * gap * (0.6 + 0.4 * gap);
  // on an upright screen it would be out of the picture too early
  const heldBack = isUpright ? 0.13 * smoothstep(0.9, 1, t) * (1 - smoothstep(0, 0.6, gap)) : 0;
  return flown * (1 - heldBack);
}

/** Moves the scarf along its path. Its heading turns from the wind to the path. */
export function fly(pose: ScarfPose, flown: number) {
  const ahead = PATH.getTangent(Math.min(1, flown + 0.06));
  const share = smoothstep(0, 0.15, flown);
  pose.place.add(PATH.getPoint(flown));
  pose.place.y += share * 0.08 * Math.sin(pose.time * 0.9);
  pose.heading = lerp(pose.heading, Math.atan2(ahead.z, ahead.x), share);
  pose.climb = lerp(pose.climb, Math.asin(ahead.y) + 0.1 * Math.sin(pose.time * 0.8), share);
}
