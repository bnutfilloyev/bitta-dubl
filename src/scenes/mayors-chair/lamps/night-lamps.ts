import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { SceneContext } from '../../../engine/types';
import { GlowingPoints, randomFlights } from '../glowing-points';
import { nextTo } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { Curtain } from './curtain';
import mothsVertex from './moths.vert.glsl?raw';

const MOTHS = 16;

/** The lights that burn all night: the street lamp with its moths, a window, the desk lamp. */
export class NightLamps extends THREE.Group {
  private readonly streetLamp: Glow;
  private readonly moths: GlowingPoints;
  private readonly window: Glow;
  private readonly deskLamp: Glow;

  constructor({ anchors }: SceneContext, shared: SharedUniforms) {
    super();
    const { street_lamp, window, desk_lamp } = anchors;
    this.streetLamp = new Glow(nextTo(street_lamp, 0, -0.04, 0), 1.5, '#ff9a34', 0.55);
    this.window = new Glow(nextTo(window, 0, 0, 0.25), 2.3, '#ff9d40', 0.13);
    this.deskLamp = new Glow(nextTo(desk_lamp, 0, -0.02, 0.05), 0.8, '#9dffb0', 0.22);
    this.moths = new GlowingPoints(randomFlights(MOTHS), mothsVertex, shared);
    this.moths.position.copy(street_lamp);
    this.add(this.streetLamp, this.moths, this.window, new Curtain(window, shared), this.deskLamp);
  }

  update({ time, presence }: Moment) {
    const flicker = 0.94 + 0.06 * Math.sin(time * 47) * Math.sin(time * 3.1);
    this.streetLamp.update(presence * flicker);
    this.moths.update(presence * 0.8);
    this.window.update(presence);
    this.deskLamp.update(presence);
  }
}
