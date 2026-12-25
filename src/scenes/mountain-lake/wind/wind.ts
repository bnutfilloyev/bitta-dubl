import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../../engine/math';
import { TREE_HEIGHT } from '../layout';

export interface Wind {
  /** 0..1 */
  gust: number;
  /** where the scarf streams to: radians in the ground plane, from +x towards +z */
  heading: number;
  /** where the tree bends to, x and z. It gives way less than the scarf */
  direction: THREE.Vector2;
  /** how far the top of the tree is bent, in metres: along the wind and across it */
  lean: THREE.Vector2;
}

/**
 * The wind comes from the lake towards the lens, so that the headlights shine through the scarf.
 * Before the scarf comes loose it turns to the next set and grows.
 */
export function windAt(t: number, time: number, isUpright: boolean): Wind {
  const { sin, cos } = Math;
  const gust = clamp(
    0.6 +
      0.24 * sin(time * 0.43) +
      0.16 * sin(time * 1.07 + 1.3) +
      0.22 * smoothstep(0.76, 0.84, t),
  );
  const towardsLens = isUpright ? 1.22 : lerp(1.22, 1.02, smoothstep(0.3, 0.5, t));
  const heading = lerp(towardsLens, 0.5, smoothstep(0.74, 0.83, t)) + 0.1 * sin(time * 0.31);
  return {
    gust,
    heading,
    direction: new THREE.Vector2(cos(heading * 0.8), sin(heading * 0.8)),
    lean: new THREE.Vector2(
      0.07 + 0.12 * gust + 0.035 * sin(time * 1.15) * (0.5 + gust) + 0.015 * sin(time * 2.6 + 1),
      0.022 * sin(time * 0.9 + 2),
    ),
  };
}

/** The bent trunk at a height above its foot, as in tree-sway.glsl but without the leaves' part. */
export function bendTrunk(point: THREE.Vector3, height: number, { direction, lean }: Wind) {
  const bend = (height / TREE_HEIGHT) ** 1.8;
  point.x += (direction.x * lean.x - direction.y * lean.y) * bend;
  point.z += (direction.y * lean.x + direction.x * lean.y) * bend;
}
