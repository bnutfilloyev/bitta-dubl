import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { SceneContext } from '../../../engine/types';
import { nextTo, type Layout } from '../layout';
import type { Moment } from '../moment';
import { LIVE_LAMP, type SharedUniforms } from '../shared-uniforms';
import { createStarPath } from './star-path';
import { StarSparks } from './star-sparks';
import { StarTrail } from './star-trail';

/** How far the star lights up the set, in metres. */
const REACH = { inFlight: 3, inChair: 3.4 };

/** A green star crosses the sky, turns, and hits the back of the chair. */
export class Star extends THREE.Group {
  readonly worldPosition = new THREE.Vector3();
  private readonly path: THREE.CatmullRomCurve3;
  private readonly head = new Glow(new THREE.Vector3(), 2.6, '#6dffa0', 1.9);
  private readonly trail: StarTrail;
  private readonly sparks: StarSparks;
  private readonly flash: Glow;
  private readonly streak: Glow;
  private readonly lamp: { position: THREE.Vector4; color: THREE.Color };

  constructor({ quality, uniforms }: SceneContext, { impact }: Layout, shared: SharedUniforms) {
    super();
    this.path = createStarPath(impact);
    this.trail = new StarTrail(this.path, shared);
    this.sparks = new StarSparks(this.path, shared, Math.round(260 * quality.particles));
    this.flash = new Glow(nextTo(impact, 0, 0.1, 0.5), 2.1, '#5dff96', 0.62);
    this.streak = new Glow(nextTo(impact, 0, 0.1, 0.55), 1, '#4dff90', 1.1);
    this.streak.geometry.scale(7.5, 0.1, 1);
    // the chair must not cut the flash
    this.flash.material.depthTest = false;
    this.streak.material.depthTest = false;
    this.lamp = {
      position: uniforms.uLampPosition.value[LIVE_LAMP.star],
      color: uniforms.uLampColor.value[LIVE_LAMP.star],
    };
    this.add(this.head, this.trail, this.sparks, this.flash, this.streak);
  }

  update({ star, presence }: Moment) {
    this.path.getPoint(star.place, this.head.position);
    this.head.update(star.head * presence);
    this.trail.update(star.place, star.trail * presence);
    this.sparks.fly(star.place, star.trail * presence);
    this.flash.update(star.flash * presence);
    this.streak.update(star.flash * presence);

    const { x, y, z } = this.localToWorld(this.worldPosition.copy(this.head.position));
    this.lamp.position.set(x, y, z, star.place < 1 ? REACH.inFlight : REACH.inChair);
    this.lamp.color.setRGB(0.18, 1.5, 0.55).multiplyScalar(star.lamp);
  }
}
