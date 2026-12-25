import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import corrections from './corrections.glsl?raw';
import { liveLightMaps } from './light-maps';
import liveLight from './live-light.glsl?raw';
import stillSurface from './still-surface.glsl?raw';

/** What has to be put right in the baked light of each part, a function in corrections.glsl. */
const CORRECTIONS: Record<string, string> = {
  bake_env: 'correctRoom',
  bake_wall: 'correctWall',
  bake_props: 'correctThings',
  bake_shav: 'correctThings',
  bake_hero: 'correctBench',
};

/** The room, the bench and the things around it. The bake holds only the blue hour of the day. */
export class StillSurfaces {
  private readonly houseShadow = { value: 0 };

  constructor(context: SceneContext, layout: Layout, shared: SharedUniforms) {
    for (const [part, correction] of Object.entries(CORRECTIONS)) {
      context.nodes[part].mesh.material.extend({
        key: `little-house ${correction}`,
        uniforms: {
          ...shared,
          ...liveLightMaps(context, part, layout.lightRanges[part]),
          uHouseShadow: this.houseShadow,
        },
        declarations: `
          #include <little_house_lantern>
          #define correctBake ${correction}
          ${liveLight}
          ${corrections}
          ${stillSurface}`,
        finish: 'light = relight(light, vMapUv, facing, grain, lensDistance);',
      });
    }
  }

  update({ building }: Moment) {
    this.houseShadow.value = building.shadow;
  }
}
