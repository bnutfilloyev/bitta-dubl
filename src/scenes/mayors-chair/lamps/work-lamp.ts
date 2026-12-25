import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { LightBeam } from '../../../effects/light-beam';
import type { Moment } from '../moment';

/** The lamp of the film crew at the edge of the set, seen on the way in and on the way out. */
export class WorkLamp extends THREE.Group {
  private readonly beam = new LightBeam({
    from: new THREE.Vector3(6.94, 2.82, -3.83),
    to: new THREE.Vector3(2.8, 0.5, -7.2),
    startRadius: 0.13,
    endRadius: 1.25,
    color: '#ffc98a',
    intensity: 0.16,
    fade: 1.1,
    smoke: 1,
  });
  private readonly glow = new Glow(new THREE.Vector3(6.9, 2.82, -3.86), 1.1, '#ffd29a', 0.6);

  constructor() {
    super();
    this.add(this.beam, this.glow);
  }

  update({ workLamp, presence, time }: Moment) {
    this.beam.update(workLamp * presence, time);
    this.glow.update(workLamp * presence);
  }
}
