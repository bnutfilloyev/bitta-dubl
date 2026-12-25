import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';

const UP = new THREE.Vector3(0, 1, 0);

/** Top edge of the wall, in metres. */
export const WALL_HEIGHT = 5.95;

/** The outline of a screen on the curved wall: angles in radians, heights in metres. */
type WallArea = [angle: number, bottom: number, angleWidth: number, height: number];

/** The extra part of set.json, in Blender axes. */
interface ScreenWallExtra extends Record<string, unknown> {
  screens: {
    center: Vec3;
    right: Vec3;
    up: Vec3;
    width: number;
    height: number;
    tube: boolean;
    on_wall?: WallArea;
  }[];
  wall: { center: [x: number, y: number]; radius: number; half_angle: number };
  /** in the axes of the car: x to the nose, y to its left side */
  car: {
    /** degrees */
    yaw: number;
    wheels: Vec3[];
    headlights: Record<'inner' | 'outer', Vec3>[];
    sign: Vec3;
  };
  turntable: { radius: number; height: number };
  softbox: { center: Vec3; width: number; depth: number };
  stage_lamps: { lens: Vec3; color: Vec3 }[];
}

export interface Screen {
  center: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  width: number;
  height: number;
  /** a picture tube bulges and has scan lines, the others are flat panels */
  isTube: boolean;
  /** left out for the screens that stand on the floor in front of the wall */
  area?: WallArea;
  /** place on the wall: -1..1 from its left end to its right end, and 0..1 up */
  across: number;
  rise: number;
}

/** The part of a cylinder on which the screens hang. */
export interface Wall {
  /** x and z */
  center: THREE.Vector2;
  radius: number;
  /** radians from its middle to its ends */
  halfAngle: number;
}

/** The taxi as it was baked. `Taxi` turns it from there. */
export interface Car {
  position: THREE.Vector3;
  /** degrees */
  yaw: number;
  nose: THREE.Vector3;
  /** direction of the axles, to the left side */
  axle: THREE.Vector3;
  /** All points are measured from `position`. */
  wheels: { hub: THREE.Vector3; isLeft: boolean }[];
  /** from the axis of the car to the hubs */
  halfTrack: number;
  headlights: Record<'inner' | 'outer', THREE.Vector3>[];
  sign: THREE.Vector3;
}

/** Where things stand on the stage, in set space. */
export interface Layout {
  screens: Screen[];
  wall: Wall;
  car: Car;
  turntable: { radius: number; height: number };
  /** the large soft lamp above the car */
  softbox: { center: THREE.Vector3; width: number; depth: number };
  stageLamps: { lens: THREE.Vector3; color: THREE.Color }[];
}

export function readLayout({ info, anchors }: SceneContext): Layout {
  const extra = info.extra as ScreenWallExtra;
  const { center, radius, half_angle } = extra.wall;
  const wall = {
    center: new THREE.Vector2(center[0], -center[1]),
    radius,
    halfAngle: half_angle,
  };
  const { softbox } = extra;
  return {
    screens: extra.screens.map((screen) => readScreen(screen, wall)),
    wall,
    car: readCar(extra.car, anchors.car),
    turntable: extra.turntable,
    softbox: { ...softbox, center: fromBlender(softbox.center) },
    stageLamps: extra.stage_lamps.map(({ lens, color }) => ({
      lens: fromBlender(lens),
      color: new THREE.Color(...color),
    })),
  };
}

function readScreen(screen: ScreenWallExtra['screens'][number], wall: Wall): Screen {
  /** the wall counts as this high for the waves that run over it */
  const TOP_OF_WAVES = 5.6;
  const { tube, on_wall, width, height } = screen;
  const center = fromBlender(screen.center);
  const angle = Math.atan2(center.x - wall.center.x, wall.center.y - center.z);
  return {
    center,
    right: fromBlender(screen.right),
    up: fromBlender(screen.up),
    width,
    height,
    isTube: tube,
    area: on_wall,
    across: angle / wall.halfAngle,
    rise: center.y / TOP_OF_WAVES,
  };
}

function readCar(car: ScreenWallExtra['car'], position: THREE.Vector3): Car {
  const yaw = THREE.MathUtils.degToRad(car.yaw);
  const fromCar = (point: Vec3) => fromBlender(point).applyAxisAngle(UP, yaw);
  return {
    position,
    yaw: car.yaw,
    nose: fromCar([1, 0, 0]),
    axle: fromCar([0, 1, 0]),
    wheels: car.wheels.map((hub) => ({ hub: fromCar(hub), isLeft: hub[1] > 0 })),
    halfTrack: Math.abs(car.wheels[0][1]),
    headlights: car.headlights.map(({ inner, outer }) => ({
      inner: fromCar(inner),
      outer: fromCar(outer),
    })),
    sign: fromCar(car.sign),
  };
}
