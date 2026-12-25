import * as THREE from 'three';
import { lerp } from '../../engine/math';
import type { SetNode } from '../../engine/types';
import type { Moment } from './moment';

/** It leans to the side like the Earth, by 23 degrees. */
const AXIS = new THREE.Vector3(Math.sin(0.401), Math.cos(0.401), 0);

export function turnGlobe({ quaternion }: SetNode, { t, time }: Moment) {
  quaternion.setFromAxisAngle(AXIS, lerp(-0.7, 0.7, t) + 0.06 * Math.sin(time * 0.5));
}
