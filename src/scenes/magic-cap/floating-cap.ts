import * as THREE from 'three';
import { Dust } from '../../effects/dust';
import { Glow } from '../../effects/glow';
import type { Frame, SceneContext, SetNode } from '../../engine/types';

const FULL_TURN = 2 * Math.PI;
const TURNS_ON_THE_WAY_UP = 2.5;
/** Radians per second, as long as the cap is in the air. */
const SPIN_SPEED = 0.16;

/** The skullcap rises from the table and turns in a golden glow. Sparks fly up around it. */
export class FloatingCap extends THREE.Group {
  private readonly cap: SetNode;
  private readonly restingHeight: number;
  private readonly sparks: Dust;
  private readonly halo: Glow;
  /** radians that the cap has turned by itself since it left the table */
  private spin = 0;

  constructor({ nodes, quality }: SceneContext) {
    super();
    this.cap = nodes.dyn_cap;
    const { x, y, z } = this.cap.position;
    this.restingHeight = y;
    this.sparks = new Dust({
      center: new THREE.Vector3(x, y + 0.5, z),
      size: new THREE.Vector3(1.5, 1.6, 1.5),
      count: Math.round(700 * quality.particles),
      color: '#ffc04d',
      pointSize: 3.4,
      ambient: 1,
      drift: new THREE.Vector3(0.02, 0.55, 0.02),
    });
    this.halo = new Glow(new THREE.Vector3(x, y + 0.48, z - 0.02), 1.5, '#ffb84a', 0.55);
    this.add(this.cap, this.sparks, this.halo);
  }

  /** `lift` is 0 on the table and 1 at the top. */
  update(lift: number, { dt, time, presence }: Frame) {
    this.spin = lift > 0 ? this.spin + SPIN_SPEED * dt : 0;
    // the way down winds the spin off, so whole turns are dropped at the top, where nobody sees it
    if (lift === 1) this.spin %= FULL_TURN;

    const { position, rotation } = this.cap;
    position.y = this.restingHeight + lift * (0.17 + 0.018 * Math.sin(time * 1.1));
    rotation.set(
      lift * 0.05 * Math.cos(time * 0.63),
      lift * (TURNS_ON_THE_WAY_UP * FULL_TURN + this.spin),
      lift * 0.06 * Math.sin(time * 0.8),
    );
    this.sparks.update(lift * presence * 1.5, time);
    this.halo.update(lift * presence);
  }
}
