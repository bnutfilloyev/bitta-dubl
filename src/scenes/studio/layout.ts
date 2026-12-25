import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';

const { degToRad } = THREE.MathUtils;

/** As Blender writes it: a point is a list of three numbers. */
type InBlender<T> = { [K in keyof T]: T[K] extends THREE.Vector3 ? Vec3 : T[K] };

/** The extra part of set.json as blender/set_studio.py writes it, in Blender axes. */
interface StudioExtra extends Record<string, unknown> {
  screens: InBlender<Tube>[];
  /** the tilt is in degrees */
  pages: InBlender<Page>[];
  sheets: [x: number, y: number, z: number, degrees: number][];
  board_size: [width: number, height: number];
  desk: [left: number, right: number, front: number, back: number, top: number];
  gobo: { center: Vec3; right: Vec3; up: Vec3; direction: Vec3; half_size: [x: number, z: number] };
  light_ranges: Record<string, number[]>;
}

/** The glass of one monitor. */
export interface Tube {
  center: THREE.Vector3;
  right: THREE.Vector3;
  facing: THREE.Vector3;
  width: number;
  height: number;
  /** how far the middle of the glass bulges out */
  bulge: number;
}

/** A script page on the wire. */
export interface Page {
  /** middle of the upper edge */
  top: THREE.Vector3;
  width: number;
  height: number;
  /** radians */
  tilt: number;
  drawing: number;
}

/** A script page on the desk. */
export interface Sheet {
  center: THREE.Vector3;
  /** radians */
  turn: number;
}

/** The blackboard on the back wall. */
export interface Board {
  center: THREE.Vector3;
  width: number;
  height: number;
}

/** The cut-out in front of the moon lamp. It throws the shape of a window on the wall. */
interface Gobo {
  center: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  facing: THREE.Vector3;
  halfSize: THREE.Vector2;
}

/** Where things stand in the room, in set space. */
export interface Layout {
  tubes: Tube[];
  pages: Page[];
  sheets: Sheet[];
  board: Board;
  desk: { center: THREE.Vector3; width: number; depth: number };
  deskLamp: THREE.Vector3;
  moonLamp: THREE.Vector3;
  gobo: Gobo;
  /** brightest value of the six baked lights, for every part of the set that has them */
  lightRanges: Record<string, number[]>;
}

export function readLayout({ info, anchors }: SceneContext): Layout {
  const { screens, pages, sheets, board_size, desk, gobo, light_ranges } =
    info.extra as StudioExtra;
  const [left, right, front, back, top] = desk;
  return {
    tubes: screens.map(({ center, right, facing, ...size }) => ({
      ...size,
      center: fromBlender(center),
      right: fromBlender(right),
      facing: fromBlender(facing),
    })),
    pages: pages.map(({ top, tilt, ...page }) => ({
      ...page,
      top: fromBlender(top),
      tilt: degToRad(tilt),
    })),
    sheets: sheets.map(([x, y, z, degrees]) => ({
      center: fromBlender([x, y, z]),
      turn: degToRad(degrees),
    })),
    board: { center: anchors.board, width: board_size[0], height: board_size[1] },
    desk: {
      center: fromBlender([(left + right) / 2, (front + back) / 2, top]),
      width: right - left,
      depth: back - front,
    },
    deskLamp: anchors.bulb,
    moonLamp: anchors.gobo_lamp,
    gobo: {
      center: fromBlender(gobo.center),
      right: fromBlender(gobo.right),
      up: fromBlender(gobo.up),
      facing: fromBlender(gobo.direction),
      halfSize: new THREE.Vector2(...gobo.half_size),
    },
    lightRanges: light_ranges,
  };
}
