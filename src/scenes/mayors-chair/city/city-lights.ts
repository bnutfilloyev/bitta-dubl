import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { interleavedPoints } from '../../../effects/points';
import { smoothstep } from '../../../engine/math';
import { GlowingPoints } from '../glowing-points';
import { nextTo, type Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { reachedAt } from '../wave';
import vertexShader from './city-lights.vert.glsl?raw';

/** The wall lamps wait until the wave has really passed. */
const LAMP_DELAY = 0.01;
/** The lamp on the side wall hangs out into the lane. */
const SIDE_WALL_X = -6.2;

/** The lamps in the lane and the windows of the city light up as the wave reaches them. */
export class CityLights extends THREE.Group {
  private readonly points: GlowingPoints;
  private readonly halos: { glow: Glow; litAt: number }[];

  constructor({ cityLights, wallLamps, impact }: Layout, shared: SharedUniforms) {
    super();
    const bulbs = wallLamps.map((lamp) => {
      const bulb = nextTo(lamp, lamp.x < SIDE_WALL_X ? 0.07 : 0, -0.045, 0.07);
      const litAt = reachedAt(bulb.distanceTo(impact)) + LAMP_DELAY;
      return [...bulb.toArray(), litAt, 2.6, Math.random()];
    });
    const windows = cityLights.map(({ position, size }) => {
      const litAt = reachedAt(position.distanceTo(impact)) + 0.045 * Math.random();
      const drawnSize = 0.35 + size * 1.1 + Math.random() * 0.5;
      return [...position.toArray(), litAt, drawnSize, Math.random()];
    });
    this.points = new GlowingPoints(
      interleavedPoints(new Float32Array([...bulbs, ...windows].flat()), {
        position: 3,
        aLitAt: 1,
        aSize: 1,
        aSeed: 1,
      }),
      vertexShader,
      shared,
    );
    this.halos = wallLamps.map((lamp) => ({
      glow: new Glow(nextTo(lamp, 0, -0.06, 0.14), 1.7, '#ffcb70', 0.34),
      litAt: reachedAt(lamp.distanceTo(impact)) + LAMP_DELAY,
    }));
    this.add(this.points, ...this.halos.map(({ glow }) => glow));
  }

  update({ t, time, city, presence }: Moment) {
    this.points.update(city * presence);
    for (const { glow, litAt } of this.halos) {
      const flicker = 0.95 + 0.05 * Math.sin(time * 30 + litAt * 900);
      glow.update(smoothstep(litAt, litAt + 0.02, t) * presence * flicker);
    }
  }
}
