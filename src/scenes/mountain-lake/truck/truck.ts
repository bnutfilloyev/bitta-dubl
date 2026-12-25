import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import type { Painting } from '../water/painting';
import { Headlight } from './headlight';
import { drawSmoke } from './smoke';
import { glaze } from './windows';

const UP = new THREE.Vector3(0, 1, 0);

/** The truck behind the tree. Its headlights strike at dusk and light up the scarf from behind. */
export class Truck extends THREE.Group {
  private readonly bakedDirection: THREE.Vector3;
  private readonly between: THREE.Vector3;
  private readonly headlights: Headlight[];
  private readonly cab: Glow;

  constructor(
    context: SceneContext,
    painting: Painting,
    private readonly shared: SharedUniforms,
  ) {
    super();
    const { headlight_left, headlight_right, headlight_direction, cab_lamp } = context.anchors;
    this.bakedDirection = headlight_direction.clone().normalize();
    this.between = headlight_left.clone().lerp(headlight_right, 0.5);
    const smoke = drawSmoke();
    this.headlights = [0, 1].map(
      (lamp) => new Headlight(lamp, this.bakedDirection, smoke, shared, context.quality.tier),
    );
    this.cab = new Glow(
      cab_lamp.clone().add(new THREE.Vector3(-0.75, -0.45, 0.35)),
      2.6,
      '#ff9d4a',
      0.1,
    );
    this.add(...this.headlights, this.cab);
    glaze(context.unlitNodes.dyn_glass, painting, shared);
  }

  update({ truck, time, presence }: Moment) {
    const { uEye, uHeadlightDirection, uHeadlightLevel } = this.shared;
    const direction = uHeadlightDirection.value;
    direction.copy(this.bakedDirection).applyAxisAngle(UP, -truck.sweep);
    direction.y += 0.115;
    direction.normalize();
    const level = truck.headlights * (0.97 + 0.03 * Math.sin(time * 31));
    uHeadlightLevel.value = level * 2.6;

    const facing = Math.max(0, uEye.value.clone().sub(this.between).normalize().dot(direction));
    for (const headlight of this.headlights) headlight.update(level * presence, facing, truck);
    this.cab.update(presence);
  }
}
