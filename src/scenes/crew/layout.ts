import * as THREE from 'three';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, Vec3 } from '../../engine/types';
import { CHAIRS } from './cues';

/** A flat thing in set.json: its size in metres and its directions in Blender axes. */
interface PanelInBlender {
  width: number;
  height: number;
  right: Vec3;
  facing: Vec3;
}

/** The extra part of set.json. */
interface CrewExtra extends Record<string, unknown> {
  chair_backs: (PanelInBlender & { cloth: Vec3 })[];
  monitor: PanelInBlender;
  door: { left: number; right: number; top: number };
  evening_ranges: Record<string, number>;
  center_light_ranges: Record<string, number>;
}

/** A flat thing in set space. */
export interface Panel {
  center: THREE.Vector3;
  width: number;
  height: number;
  right: THREE.Vector3;
  facing: THREE.Vector3;
}

export interface Chair {
  /** the canvas with the name */
  back: Panel;
  /** how much red, green and blue light the canvas gives back, 0..1 */
  cloth: Vec3;
  /** the bulb of the lamp above it */
  lamp: THREE.Vector3;
  /** the point the lamp shines at */
  seat: THREE.Vector3;
}

/** Where things stand in the hall, in set space. */
export interface Layout {
  chairs: Chair[];
  monitor: Panel;
  door: { left: number; right: number; top: number; z: number };
  /** brightest value of the second and third baked layer, for every part of the set */
  eveningRanges: Record<string, number>;
  centerLightRanges: Record<string, number>;
  recordLamp: THREE.Vector3;
  workLight: THREE.Vector3;
  teaGlasses: THREE.Vector3[];
  /** around the make-up mirror. The first two are its lower corners. */
  mirrorBulbs: THREE.Vector3[];
  chargerLights: THREE.Vector3[];
  /** the ends of the bar over the bin with the film strips */
  filmBar: THREE.Vector3[];
}

const SEAT_HEIGHT = 0.55;

export function readLayout({ info, anchors }: SceneContext): Layout {
  const extra = info.extra as CrewExtra;
  const numbered = (name: string, count: number) =>
    Array.from({ length: count }, (_, i) => anchors[`${name}_${i}`]);
  const panel = (center: THREE.Vector3, { width, height, right, facing }: PanelInBlender) => ({
    center,
    width,
    height,
    right: fromBlender(right),
    facing: fromBlender(facing),
  });

  const lamps = numbered('lamp', CHAIRS);
  const feet = numbered('chair_foot', CHAIRS);
  const chairs = numbered('chair_back', CHAIRS).map((center, i): Chair => ({
    back: panel(center, extra.chair_backs[i]),
    cloth: extra.chair_backs[i].cloth,
    lamp: lamps[i],
    seat: feet[i].clone().setY(SEAT_HEIGHT),
  }));
  return {
    chairs,
    monitor: panel(anchors.monitor, extra.monitor),
    door: { ...extra.door, z: anchors.door.z },
    eveningRanges: extra.evening_ranges,
    centerLightRanges: extra.center_light_ranges,
    recordLamp: anchors.record_lamp,
    workLight: anchors.work_light,
    teaGlasses: numbered('tea_glass', 3),
    mirrorBulbs: numbered('mirror_bulb', 13),
    chargerLights: numbered('charger_light', 6),
    filmBar: [anchors.film_bin_left, anchors.film_bin_right],
  };
}
