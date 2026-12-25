import * as THREE from 'three';
import { sinceStrike } from '../cues';
import type { Chair } from '../layout';
import type { Moment } from '../moment';

/** The pipe that the lamps hang from, in metres above the floor. */
export const PIPE_HEIGHT = 4.15;

/** The lamps hang on long flexes: they sway in the draught, and more when they have just struck. */
export class SwingingLamps {
  /** how far each lamp hangs off the vertical, in metres per metre of flex (x and z) */
  readonly swing: THREE.Vector2[];
  /** the bulbs in world space */
  readonly bulbs: THREE.Vector3[];
  /** the directions they shine in, in world space */
  readonly aims: THREE.Vector3[];

  constructor(
    private readonly group: THREE.Group,
    private readonly chairs: Chair[],
  ) {
    this.swing = chairs.map(() => new THREE.Vector2());
    this.bulbs = chairs.map(() => new THREE.Vector3());
    this.aims = chairs.map(() => new THREE.Vector3());
  }

  update({ t, time }: Moment) {
    this.chairs.forEach(({ lamp, seat }, i) => {
      const age = sinceStrike(i, t);
      const kick = age > 0 ? 0.02 * Math.exp(-age * 1.1) * Math.min(1, age * 6) : 0;
      const amplitude = 0.0035 + kick;
      this.swing[i].set(
        amplitude * Math.sin(time * 2.2 + i * 1.9),
        amplitude * 0.7 * Math.sin(time * 2.05 + i * 2.7 + 1),
      );
      this.toWorld(lamp, i, this.bulbs[i]);
      this.toWorld(seat, i, this.aims[i]).sub(this.bulbs[i]).normalize();
    });
  }

  /** Turns a point below the pipe with the lamp. */
  private toWorld(point: THREE.Vector3, lamp: number, target: THREE.Vector3) {
    const { x, y } = this.swing[lamp];
    const flex = PIPE_HEIGHT - point.y;
    target.set(point.x + x * flex, point.y, point.z + y * flex);
    return this.group.localToWorld(target);
  }
}
