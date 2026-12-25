import type { SceneContext } from '../../../engine/types';
import type { ChairShadow } from '../chair/floating-chair';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import corrections from './corrections.glsl?raw';
import redCarpet from './red-carpet.glsl?raw';
import spotlightPool from './spotlight-pool.glsl?raw';

interface Surface {
  /** how much of the green paint it takes, 0..1 */
  paint: number;
  /** how much of the burning edge, 1 if left out */
  burn?: number;
  /** its own code, runs before the live lamps and at the end */
  light?: string;
  finish?: string;
}

const TELEPHONE: Surface = { paint: 0.15 };

/** The lane turns green, the carpet stays red, the desk and the telephones only catch a gleam. */
const SURFACES: Record<string, Surface> = {
  // the ground and the houses
  bake_env: { paint: 0.92, light: 'light = liftBucketShadow(light);' },
  // the taxi, the gate, the pole and all that leans on the walls
  bake_props: { paint: 0.86, light: 'light = keepTaxiWhite(light);' },
  // the carpet and the desk
  bake_hero: {
    paint: 0.14,
    burn: 0.45,
    light: 'Carpet carpet = carpetAt(light); light = deepRed(light, carpet);',
    finish: 'light = dampRed(light, carpet);',
  },
  // the floor and the lamps of the film stage around the lane
  bake_stage: { paint: 0.7 },
  dyn_ph0: TELEPHONE,
  dyn_ph1: TELEPHONE,
  dyn_ph2: TELEPHONE,
  dyn_hs0: TELEPHONE,
  dyn_hs1: TELEPHONE,
  dyn_hs2: TELEPHONE,
};

/** Everything baked in the lane: the wave paints it and the spotlight falls on it. */
export class Street {
  private readonly uniforms;

  constructor(
    { group, nodes, unlitNodes }: SceneContext,
    chairShadow: ChairShadow,
    shared: SharedUniforms,
  ) {
    const taxi = unlitNodes.dyn_glass.position.clone().setY(0.6);
    this.uniforms = {
      ...shared,
      ...chairShadow,
      uTaxi: { value: group.localToWorld(taxi) },
      uSpotlight: { value: 0 },
      uCaptionShade: { value: 0 },
    };
    for (const [part, surface] of Object.entries(SURFACES)) {
      const { paint, burn = 1, light = '', finish = '' } = surface;
      nodes[part].mesh.material.extend({
        key: `mayors-chair street ${light} ${finish}`,
        uniforms: {
          ...this.uniforms,
          uPaintShare: { value: paint },
          uBurnShare: { value: burn },
        },
        declarations: `#include <mayors_chair_paint>\n${spotlightPool}${redCarpet}${corrections}`,
        light,
        finish: `
          light = wetPaint(light, facing);
          light = spotlightPool(light, texel);
          light = shadeCaptionSide(light);
          ${finish}
          light = max(light, 0.0);`,
      });
    }
  }

  update({ spotlight, captionShade, livePower }: Moment) {
    this.uniforms.uSpotlight.value = spotlight * livePower;
    this.uniforms.uCaptionShade.value = captionShade;
  }
}
