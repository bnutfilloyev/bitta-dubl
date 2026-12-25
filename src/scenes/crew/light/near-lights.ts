import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';

/** The monitor and the red lamp of the film camera also light what stands next to them. */
export class NearLights {
  private readonly monitor: THREE.Color;
  private readonly recordLamp: THREE.Color;

  constructor({ group, uniforms }: SceneContext, { monitor, recordLamp }: Layout) {
    const place = (lamp: THREE.Vector4, point: THREE.Vector3, reach: number) => {
      const { x, y, z } = group.localToWorld(point.clone());
      lamp.set(x, y, z, reach);
    };
    const inFrontOfScreen = monitor.center.clone().addScaledVector(monitor.facing, 0.22);
    place(uniforms.uLampPosition.value[0], inFrontOfScreen, 0.55);
    place(uniforms.uLampPosition.value[1], recordLamp, 0.078);
    [this.monitor, this.recordLamp] = uniforms.uLampColor.value;
  }

  update({ monitor, recordLamp, presence }: Moment) {
    this.monitor.setRGB(0.35, 0.95, 1.25).multiplyScalar(monitor * presence);
    this.recordLamp.setRGB(5, 0.15, 0.1).multiplyScalar(recordLamp * presence);
  }
}
