import * as THREE from 'three';
import type { Quality, SceneContext } from '../../../engine/types';

/**
 * What lights the walls and the desks in the dark, the most important first. Weaker devices leave
 * out the last ones. The bell is silent before the bicycle takes off, so they share a lamp.
 */
const LAMPS = [
  'surgical lamp',
  'pendant',
  'rocket',
  'bell or bicycle',
  'saturn',
  'kite',
  'white bird',
  'yellow bird',
  'paper plane',
] as const;

export type LampName = (typeof LAMPS)[number];

const LAMP_COUNT: Record<Quality['tier'], number> = { high: 9, mid: 7, low: 5 };

interface LampLight {
  /** in set space */
  position: THREE.Vector3;
  /** in metres */
  reach: number;
  color: THREE.Color;
  level: number;
}

/** Live lamps on top of the baked light. Goes with `room-light.glsl`. */
export class RoomLamps {
  readonly count: number;
  readonly uniforms;
  private readonly group: THREE.Group;

  constructor({ group, quality }: SceneContext) {
    this.group = group;
    this.count = LAMP_COUNT[quality.tier];
    const forEachLamp = <T>(create: () => T) => Array.from({ length: this.count }, create);
    this.uniforms = {
      uRoomLamps: { value: forEachLamp(() => new THREE.Vector4(0, -99, 0, 1)) },
      uRoomLampColors: { value: forEachLamp(() => new THREE.Color(0, 0, 0)) },
      uPendantAxis: { value: new THREE.Vector3(0, 1, 0) },
    };
  }

  /** A lamp that nothing lights in this frame stays dark. */
  startFrame() {
    for (const color of this.uniforms.uRoomLampColors.value) color.setRGB(0, 0, 0);
  }

  light(name: LampName, { position, reach, color, level }: LampLight) {
    const i = LAMPS.indexOf(name);
    if (level <= 0 || i >= this.count) return;
    const { x, y, z } = this.group.localToWorld(position.clone());
    this.uniforms.uRoomLamps.value[i].set(x, y, z, reach);
    this.uniforms.uRoomLampColors.value[i].copy(color).multiplyScalar(level);
  }

  /** Turns the shade of the pendant, so that its pool of light swings with it. */
  turnPendant(rotation: THREE.Quaternion) {
    this.uniforms.uPendantAxis.value
      .set(0, 1, 0)
      .applyQuaternion(rotation)
      .transformDirection(this.group.matrixWorld);
  }
}
