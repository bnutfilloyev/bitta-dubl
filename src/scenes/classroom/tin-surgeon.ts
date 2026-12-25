import * as THREE from 'three';
import { Glow } from '../../effects/glow';
import { clamp, lerp, plateau, smoothstep } from '../../engine/math';
import { fromBlender } from '../../engine/ring';
import type { SceneContext, SetNode } from '../../engine/types';
import type { FlightPath } from './flight/flight-path';
import type { Moment } from './moment';

/**
 * The axis through his shoulders, he stands turned by 16 degrees. His arm and the wind-up key in
 * his side turn on it.
 */
const SHOULDERS = new THREE.Vector3(Math.cos(0.279), 0, -Math.sin(0.279));

/** The crown of his head and his eyes, seen from the pivot of the head. */
const CROWN = new THREE.Vector3(-0.035, 0.22, 0);
const EYES = [-1, 1].map((side) =>
  // his head is a little turned in the bake
  fromBlender([side * 0.04366, -0.09912, 0.08732]).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    -0.105,
  ),
);

/** A wind-up toy on the desk. He follows the rocket with his eyes and then looks at the viewer. */
export class TinSurgeon {
  private readonly head: SetNode;
  private readonly arm: SetNode;
  private readonly key: SetNode;
  private readonly eyes: Glow[];

  constructor(
    { nodes }: SceneContext,
    private readonly rocketPath: FlightPath,
  ) {
    this.head = nodes.dyn_head;
    this.arm = nodes.dyn_arm;
    this.key = nodes.dyn_key;
    this.eyes = EYES.map((place) => new Glow(place, 0.15, '#ffa030', 1));
    this.head.add(...this.eyes);
  }

  /** The place on his head where a bird can sit. */
  get crown() {
    return CROWN.clone().applyQuaternion(this.head.quaternion).add(this.head.position);
  }

  update(moment: Moment) {
    const { t, time, airLevel, darkness } = moment;
    const atViewer = smoothstep(0.7, 0.75, t);
    this.turnHead(moment, atViewer);

    const isBlinking = time % 4.3 < 0.12;
    const brightness = isBlinking ? 0 : lerp(0.14 + 0.2 * darkness, 0.55, atViewer);
    for (const eye of this.eyes) eye.update(airLevel * brightness);

    this.key.quaternion.setFromAxisAngle(SHOULDERS, time * 1.1 + t * 26);
    const waving = plateau(t, 0.66, 0.72, 0.78, 0.84) * (1 + 0.5 * Math.sin(time * 5));
    this.arm.quaternion.setFromAxisAngle(
      SHOULDERS,
      -0.1 - 0.26 * waving + 0.05 * Math.sin(time * 1.4),
    );
  }

  /** `atViewer` is 0 while he looks into the room and 1 when he looks into the camera. */
  private turnHead({ t, time }: Moment, atViewer: number) {
    const { x, y } = this.rocketPath.placeAt(t).sub(this.head.position);
    const following = plateau(t, 0.36, 0.42, 0.7, 0.75);
    const nod = lerp(0.16, clamp(-0.42 * y, -0.34, 0.22), following);
    const turn = lerp(1.12, 1.15 * Math.tanh(x * 1.3), following);
    const tilt = 0.11 * plateau(t, 0.75, 0.765, 0.79, 0.81) + 0.02 * Math.sin(time * 0.9);
    this.head.rotation.set(
      (1 - atViewer) * nod + 0.02 * Math.sin(time * 1.1),
      (1 - atViewer) * turn + atViewer * 0.05 * Math.sin(time * 0.8),
      atViewer * tilt,
      'YXZ',
    );
  }
}
