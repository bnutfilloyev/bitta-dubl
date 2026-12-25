import * as THREE from 'three';
import { Glow } from '../../effects/glow';
import { LightBeam } from '../../effects/light-beam';
import { smoothstep } from '../../engine/math';
import type { SceneContext } from '../../engine/types';
import type { Moment } from './moment';

/** Two film lamps at the edges of the set. The camera passes the cold one first. */
export class StageLamps extends THREE.Group {
  private readonly coldBeam: LightBeam;
  private readonly coldLens: Glow;
  private readonly warmBeam: LightBeam;
  private readonly warmLens: Glow;

  constructor({ anchors: { left_lamp: left, right_lamp: right } }: SceneContext) {
    super();
    this.coldBeam = new LightBeam({
      from: left,
      to: new THREE.Vector3(-3.6, 2.6, -6.1),
      startRadius: 0.15,
      endRadius: 0.95,
      color: '#a8dcff',
      intensity: 0.05,
      fade: 1.3,
      smoke: 0.7,
    });
    this.warmBeam = new LightBeam({
      from: right,
      to: new THREE.Vector3(3.6, 2.87, -5.9),
      startRadius: 0.16,
      endRadius: 1,
      color: '#ffb56a',
      intensity: 0.07,
      fade: 1.3,
      smoke: 0.7,
    });
    const leftLens = left.clone().add(new THREE.Vector3(0.17, 0, -0.23));
    const rightLens = right.clone().add(new THREE.Vector3(-0.12, 0, -0.24));
    this.coldLens = new Glow(leftLens, 0.9, '#cfeaff', 0.5);
    this.warmLens = new Glow(rightLens, 1.1, '#ffd09a', 0.55);
    this.add(this.coldBeam, this.coldLens, this.warmBeam, this.warmLens);
  }

  /** They are off while the camera is inside the set. */
  update({ t, time, airLevel }: Moment) {
    const cold = airLevel * (1 - smoothstep(0.12, 0.22, t));
    const warm = airLevel * smoothstep(0.88, 0.97, t);
    this.coldBeam.update(cold, time);
    this.coldLens.update(cold);
    this.warmBeam.update(warm, time);
    this.warmLens.update(warm);
  }
}
