import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';

/** The extra part of set.json, in Blender axes. */
interface MayorsChairExtra extends Record<string, unknown> {
  /** the way the chair faces, in degrees, 0 = straight out of the set */
  chair_yaw: number;
  /** lit windows on the painted cloth */
  city_lights: [x: number, y: number, z: number, size: number][];
  wall_lamps: Vec3[];
  /** points along every wire, from the pole outwards */
  wires: Vec3[][];
}

/** Where things are, in set space. */
export interface Layout {
  /** the place in the back of the chair that the star hits */
  impact: THREE.Vector3;
  /** the way the chair faces in the baked file, in radians */
  chairYaw: number;
  cityLights: { position: THREE.Vector3; size: number }[];
  wallLamps: THREE.Vector3[];
  wires: THREE.CatmullRomCurve3[];
}

export function readLayout({ info, anchors }: Pick<SceneContext, 'info' | 'anchors'>): Layout {
  const { chair_yaw, city_lights, wall_lamps, wires } = info.extra as MayorsChairExtra;
  return {
    impact: nextTo(anchors.chair, 0, 1.05, 0),
    chairYaw: THREE.MathUtils.degToRad(chair_yaw),
    cityLights: city_lights.map(([x, y, z, size]) => ({ position: fromBlender([x, y, z]), size })),
    wallLamps: wall_lamps.map(fromBlender),
    wires: wires.map((points) => new THREE.CatmullRomCurve3(points.map(fromBlender))),
  };
}

/** A place so many metres to the right, above and in front of another one. */
export const nextTo = (place: THREE.Vector3, x: number, y: number, z: number) =>
  place.clone().add(new THREE.Vector3(x, y, z));
