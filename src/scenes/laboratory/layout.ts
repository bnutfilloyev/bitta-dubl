import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';

/** The extra part of set.json, in Blender axes. */
interface LaboratoryExtra extends Record<string, unknown> {
  flask_profile: [radius: number, height: number][];
  side_arm: Vec3[];
  condenser_coil: Vec3[];
  bottles: [x: number, y: number, z: number, radius: number, height: number][];
  fluorescent_tubes: [Vec3, Vec3][];
  mirror_bulbs: Vec3[];
  window: { left: number; right: number; bottom: number; top: number; depth: number };
  sun: { position: Vec3; target: Vec3 };
}

/** `position` is the middle of its foot. */
export interface Bottle {
  position: THREE.Vector3;
  radius: number;
  height: number;
}

/** The glass of the window. The wall it is in is parallel to the xy plane, at `z`. */
export interface Pane {
  left: number;
  right: number;
  bottom: number;
  top: number;
  z: number;
}

/** Where things stand in the room, in set space. */
export interface Layout {
  /** middle of the floor of the flask */
  flask: THREE.Vector3;
  /** inner wall of the flask from the floor to the rim: radius and height */
  flaskProfile: THREE.Vector2[];
  mouth: THREE.Vector3;
  heart: THREE.Vector3;
  flame: THREE.Vector3;
  /** from the neck of the flask through the side arm and the spiral to the outlet */
  pipe: THREE.Vector3[];
  bottles: Bottle[];
  /** both ends of each fluorescent tube */
  tubes: [THREE.Vector3, THREE.Vector3][];
  mirrorBulbs: THREE.Vector3[];
  window: Pane;
  sun: { position: THREE.Vector3; target: THREE.Vector3 };
  /** height of the bench, and where its front edge is */
  bench: { y: number; frontZ: number };
  /** where the dress on the costume rail ends, just above the floor */
  dress: THREE.Vector3;
}

export function readLayout({ info, anchors }: SceneContext): Layout {
  const extra = info.extra as LaboratoryExtra;
  const { depth, ...pane } = extra.window;
  return {
    flask: anchors.flask,
    flaskProfile: extra.flask_profile.map((point) => new THREE.Vector2(...point)),
    mouth: anchors.flask_mouth,
    heart: anchors.heart,
    flame: anchors.burner_flame,
    // the first point of the spiral lies on the end of the side arm
    pipe: [...extra.side_arm, ...extra.condenser_coil.slice(1)].map(fromBlender),
    bottles: extra.bottles.map(([x, y, z, radius, height]) => ({
      position: fromBlender([x, y, z]),
      radius,
      height,
    })),
    tubes: extra.fluorescent_tubes.map(([from, to]) => [fromBlender(from), fromBlender(to)]),
    mirrorBulbs: extra.mirror_bulbs.map(fromBlender),
    window: { ...pane, z: -depth },
    sun: { position: fromBlender(extra.sun.position), target: fromBlender(extra.sun.target) },
    bench: { y: 0.94, frontZ: -5 },
    dress: new THREE.Vector3(5.74, 0.16, -3.4),
  };
}
