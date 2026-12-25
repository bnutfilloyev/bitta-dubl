import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { fromBlender } from '../../../engine/ring';
import type { SceneContext, Vec3 } from '../../../engine/types';
import type { Moment } from '../moment';

/** In front of the face, so that the brows do not cut the glow. */
const OUT_OF_SOCKET = new THREE.Vector3(0, 0, 0.2);

/** From between the eyes to the place from where their light reaches the village. */
const EYES_TO_LAMP = new THREE.Vector3(0, -0.5, 0.6);

/** The glow of both eyes and the light they throw on the set. */
export class Eyes extends THREE.Group {
  private readonly restPlaces: THREE.Vector3[];
  private readonly glows = [0, 1].map(() => new Glow(new THREE.Vector3(), 0.4, '#ff7a14', 0.75));
  private readonly lampPosition: THREE.Vector4;
  private readonly lampColor: THREE.Color;

  constructor(
    private readonly context: SceneContext,
    [x, y, z]: Vec3,
  ) {
    super();
    this.restPlaces = [x, -x].map((side) => fromBlender([side, y, z]).add(OUT_OF_SOCKET));
    this.lampPosition = context.uniforms.uLampPosition.value[0];
    this.lampColor = context.uniforms.uLampColor.value[0];
    this.add(...this.glows);
  }

  /** They move with the head. */
  update({ eyes, presence }: Moment, head: THREE.Matrix4) {
    const { group, anchors } = this.context;
    const lamp = new THREE.Vector3();
    this.glows.forEach((glow, i) => {
      glow.position.copy(this.restPlaces[i]).applyMatrix4(head).add(anchors.giant);
      glow.update(eyes * presence * 0.3);
      lamp.addScaledVector(glow.position, 0.5);
    });
    const { x, y, z } = group.localToWorld(lamp.add(EYES_TO_LAMP));
    this.lampPosition.set(x, y, z, 2.3);
    this.lampColor.setRGB(1.5 * eyes, eyes, 0.28 * eyes);
  }
}
