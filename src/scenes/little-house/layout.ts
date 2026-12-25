import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';

/** The house stands a little askew on the bench, as it was baked. */
const HOUSE_TURN = THREE.MathUtils.degToRad(-13);
const UP = new THREE.Vector3(0, 1, 0);

/** Blender axes, the rotation as w, x, y, z */
interface BakedPlace {
  position: Vec3;
  rotation: [w: number, x: number, y: number, z: number];
}

interface BakedBoard {
  stacked: BakedPlace;
  built: BakedPlace;
  /** unit vector towards the side from which it comes to its seat */
  approach: Vec3;
  /** along its own axes */
  size: Vec3;
}

/** The brightest value of each baked light. */
export interface LightRange {
  sun_bounce: number;
  house_lamp: number;
}

/** The extra part of set.json, in Blender axes. */
export interface LittleHouseExtra extends Record<string, unknown> {
  window: { center: Vec3; half_size: number };
  /** the bars of the window as lines in a square, 0..1 */
  lattice: Lattice;
  bench: { min: Vec3; max: Vec3 };
  stack: { min: Vec3; max: Vec3 };
  /** in the order of building */
  boards: BakedBoard[];
  light_ranges: Record<string, LightRange>;
  /** the lamp in the house as it was baked */
  lamp_watts: number;
}

export interface Lattice {
  lines: [x1: number, y1: number, x2: number, y2: number][];
  bar_width: number;
}

export interface Place {
  position: THREE.Vector3;
  rotation: THREE.Quaternion;
}

export interface BoardPlan {
  stacked: Place;
  built: Place;
  approach: THREE.Vector3;
  /** along its own axes */
  size: THREE.Vector3;
}

/** Where things stand in the room, in set space. */
export interface Layout {
  window: { center: THREE.Vector3; halfSize: number };
  lattice: Lattice;
  /** the top of the bench, without its legs */
  bench: THREE.Box3;
  stack: THREE.Box3;
  boards: BoardPlan[];
  /** from the axes of the house, which has its origin on the bench, to the set */
  houseToSet: THREE.Matrix4;
  lightRanges: Record<string, LightRange>;
  lampWatts: number;
}

export function readLayout({ info, anchors }: SceneContext): Layout {
  const extra = info.extra as LittleHouseExtra;
  return {
    window: { center: fromBlender(extra.window.center), halfSize: extra.window.half_size },
    lattice: extra.lattice,
    bench: boxOf(extra.bench),
    stack: boxOf(extra.stack),
    boards: extra.boards.map(readBoard),
    houseToSet: new THREE.Matrix4().makeRotationAxis(UP, HOUSE_TURN).setPosition(anchors.house),
    lightRanges: extra.light_ranges,
    lampWatts: extra.lamp_watts,
  };
}

const boxOf = ({ min, max }: { min: Vec3; max: Vec3 }) =>
  new THREE.Box3().setFromPoints([fromBlender(min), fromBlender(max)]);

export const readBoard = ({
  stacked,
  built,
  approach,
  size: [width, depth, height],
}: BakedBoard): BoardPlan => ({
  stacked: placeOf(stacked),
  built: placeOf(built),
  approach: fromBlender(approach),
  size: new THREE.Vector3(width, height, depth),
});

const placeOf = ({ position, rotation: [w, x, y, z] }: BakedPlace): Place => ({
  position: fromBlender(position),
  rotation: new THREE.Quaternion(x, z, -y, w),
});
