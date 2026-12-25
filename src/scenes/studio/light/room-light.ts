import * as THREE from 'three';
import { clamp, lerp } from '../../../engine/math';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import { FIRE_COLOR, FLASH_COLOR } from './baked-lights';

/** The lamps stand this far in front of the glass. */
const LAMP_DISTANCE = 0.34;

/** Stands in for the light of a tube. `reach` is in metres. */
const tubeLamp = (reach: number) => ({
  position: new THREE.Vector3(),
  color: new THREE.Color(),
  reach,
});

/**
 * The light of the room for things that are drawn live and have no baked light: paper and chalk.
 * Goes with `#include <studio_room_light>`.
 */
export class RoomLight {
  readonly uniforms;
  /** in front of the first two tubes, the third and the fourth */
  private readonly lamps = [tubeLamp(0.85), tubeLamp(0.8), tubeLamp(0.95)];
  private readonly inFront: THREE.Vector3[];
  private readonly outOfFire: THREE.Vector3;

  constructor({ tubes, deskLamp, moonLamp, gobo }: Layout) {
    this.outOfFire = tubes[3].facing;
    this.inFront = tubes.map(({ center, facing }) =>
      center.clone().addScaledVector(facing, LAMP_DISTANCE),
    );
    this.lamps[1].position.copy(this.inFront[2]);
    this.uniforms = {
      uTubeLamps: { value: this.lamps },
      uDeskLamp: { value: deskLamp },
      uMoonLamp: { value: moonLamp },
      uGoboCenter: { value: gobo.center },
      uGoboRight: { value: gobo.right },
      uGoboUp: { value: gobo.up },
      uGoboFacing: { value: gobo.facing },
      uGoboHalfSize: { value: gobo.halfSize },
    };
  }

  update({ tubes, ignition, escape, presence }: Moment) {
    const { inFront, outOfFire } = this;
    const [pairLamp, forestLamp, fireLamp] = this.lamps;
    const [heartbeat, chalk, forest, fire] = tubes.map(({ light }) => light * presence);

    // one lamp serves the first two tubes and stands nearer to the brighter one
    const towardsChalk = clamp(chalk / (heartbeat + chalk + 1e-4));
    pairLamp.position.lerpVectors(inFront[0], inFront[1], towardsChalk);
    pairLamp.color.setRGB(0.55, 1, 0.86).multiplyScalar(heartbeat * 1.7 + chalk * 1.5);

    forestLamp.color.setRGB(0.72, 0.95, 1).multiplyScalar(forest * 2.1);

    // the light climbs with the flames
    fireLamp.position.copy(inFront[3]).addScaledVector(outOfFire, 0.2 * escape);
    fireLamp.position.x += 0.12 * escape;
    fireLamp.position.y += 0.42 * escape;
    fireLamp.reach = 0.95 + 0.55 * escape;
    fireLamp.color
      .lerpColors(FLASH_COLOR, FIRE_COLOR, ignition)
      .multiplyScalar(fire * lerp(0.55, 1, ignition) * (3.5 + 5.5 * escape));
  }
}
