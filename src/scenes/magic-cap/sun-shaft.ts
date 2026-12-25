import * as THREE from 'three';
import { Dust } from '../../effects/dust';
import { LightBeam } from '../../effects/light-beam';
import type { SceneContext } from '../../engine/types';

/** Metres that the beam goes on past the tabletop, so that its end is hidden under the floor. */
const PAST_TABLE = 0.9;

/** The sun falls through the broken roof onto the cap, and the dust of the room glitters in it. */
export class SunShaft extends THREE.Group {
  private readonly beam: LightBeam;
  private readonly motes: Dust;

  constructor({ anchors, quality }: SceneContext) {
    super();
    const { sun_from: from, sun_to: to } = anchors;
    const direction = to.clone().sub(from).normalize();
    this.beam = new LightBeam({
      from,
      to: to.clone().addScaledVector(direction, PAST_TABLE),
      startRadius: 0.55,
      endRadius: 1.55,
      color: '#ffc27a',
      intensity: 0.34,
      smoke: 0.9,
      fade: 0.35,
    });
    this.motes = new Dust({
      center: new THREE.Vector3(0.2, 1.7, -5.4),
      size: new THREE.Vector3(6, 3.6, 5),
      count: Math.round(2600 * quality.particles),
      color: '#ffd9a0',
      pointSize: 2.6,
      ambient: 0.035,
      cone: { from, to, startRadius: 0.55, endRadius: 1.5 },
    });
    this.add(this.beam, this.motes);
  }

  update(level: number, presence: number, time: number) {
    this.beam.update(level, time);
    this.motes.update(presence * 1.3, time);
  }
}
