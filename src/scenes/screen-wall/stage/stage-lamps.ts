import * as THREE from 'three';
import { Dust } from '../../../effects/dust';
import { Glow } from '../../../effects/glow';
import { LightBeam } from '../../../effects/light-beam';
import type { Quality } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';

/** A warm and a cold lamp shine from the top corners of the wall down to the car. */
export const BACK_LIGHTS = [
  {
    from: new THREE.Vector3(-5, 6.3, -9.2),
    to: new THREE.Vector3(0.4, 0.5, -5.3),
    color: '#ffb06a',
  },
  {
    from: new THREE.Vector3(5, 6.3, -9.2),
    to: new THREE.Vector3(-0.3, 0.5, -5.4),
    color: '#9cc0ff',
  },
];

/** The lamps on the truss and the air that they light up. */
export class StageLamps extends THREE.Group {
  private readonly lenses: Glow[];
  private readonly beams: LightBeam[];
  private readonly haze: Glow;
  private readonly motes: Dust;

  constructor({ stageLamps }: Layout, { tier, particles }: Quality) {
    super();
    const lamps = tier === 'low' ? [] : stageLamps;
    this.lenses = lamps.map(({ lens, color }) => new Glow(lens, 0.85, color, 0.8));
    this.beams = BACK_LIGHTS.map(
      (lamp) =>
        new LightBeam({
          ...lamp,
          startRadius: 0.08,
          endRadius: 0.7,
          intensity: 0.017,
          smoke: 0.9,
          fade: 0.8,
        }),
    );
    this.haze = new Glow(new THREE.Vector3(0, 2.6, -8.6), 15, '#ffffff', 0.016);
    this.motes = new Dust({
      center: new THREE.Vector3(0, 1.9, -5),
      size: new THREE.Vector3(9, 3.8, 7),
      count: Math.round(1500 * particles),
      color: '#dfe6ff',
      pointSize: 2,
      ambient: 0.1,
    });
    this.add(...this.lenses, ...this.beams, this.haze, this.motes);
  }

  update({ time, presence, power, airLevel, drive }: Moment, [left, right]: THREE.Color[]) {
    this.lenses.forEach((lens, i) => {
      lens.update(airLevel * (0.55 + 0.1 * Math.sin(time * 0.7 + i)));
    });
    this.beams.forEach((beam) => beam.update(airLevel, time));
    this.motes.update(airLevel, time);
    // the haze in front of the wall takes its colour from the screens
    this.haze.color.copy(left).add(right);
    this.haze.update(presence * Math.min(1.2, power) * (1 - 0.55 * drive));
  }
}
