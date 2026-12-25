import { DEPARTURE } from '../../engine/ring';
import type { SceneDef, Vec3 } from '../../engine/types';
import { Flame } from './burner/flame';
import { Condenser } from './condenser/condenser';
import { Flask } from './flask/flask';
import { Glassware } from './flask/glassware';
import { readLayout } from './layout';
import { Burst } from './mishap/burst';
import { GlowingBottles } from './mishap/glowing-bottles';
import { PinkWave } from './mishap/pink-wave';
import { Sparks } from './mishap/sparks';
import { EXPOSURE, momentOf } from './moment';
import { LiveLamps } from './room/live-lamps';
import { MirrorBulbs } from './room/mirror-bulbs';
import { Sunlight } from './room/sunlight';
import { TubeLights } from './room/tube-lights';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { Fog } from './vapour/fog';
import { Heart } from './vapour/heart';
import { Overflow } from './vapour/overflow';

const SATURATION = 1.12;

/** The colours get stronger when the room turns pink, so `update` writes to it. */
const grade = {
  saturation: SATURATION,
  contrast: 1.17,
  lift: [0.002, 0.003, 0.004] satisfies Vec3,
  gain: [1.02, 1, 0.99] satisfies Vec3,
  bloom: 0.95,
};

/**
 * A love potion. It climbs in the flask, runs through the spiral condenser and boils over. The
 * vapour gathers into a beating heart. Then the experiment goes wrong: a flash, a wave of pink
 * repaints the room, every bottle lights up, and what is left of the heart drifts to a dress.
 */
export const laboratory: SceneDef = {
  id: 'laboratory',
  length: 3.4,
  exposure: EXPOSURE,
  grade,
  camera: [
    { t: 0, pos: [-7.4, -4.6, 2.3], look: [-0.75, 6, 1.45], fov: 37 },
    { t: 0.25, pos: [-1.5, 0.15, 1.86], look: [0.1, 6.2, 1.46], fov: 39 },
    { t: 0.43, pos: [-0.5, 3.78, 1.55], look: [0.03, 5.35, 1.45], fov: 32 },
    { t: 0.555, pos: [-0.6, 3.02, 1.53], look: [0.04, 5.35, 1.8], fov: 34.5 },
    { t: 0.7, pos: [-0.62, 2.36, 1.63], look: [0.16, 5.6, 1.83], fov: 37.5 },
    { t: 0.82, pos: [-0.5, 1.6, 1.76], look: [0.45, 6, 1.74], fov: 41 },
    DEPARTURE,
  ],
  setup(context) {
    const { group, uniforms, quality } = context;
    const { tier, particles } = quality;
    const layout = readLayout(context);
    const shared = createSharedUniforms(context);

    const objects = [
      new Flask(layout, shared, quality),
      new Condenser(layout.pipe, shared, quality),
      new Flame(layout.flame, shared),
      new Overflow(layout, shared, tier),
      new Fog(layout, shared, tier),
      new Heart(layout.heart, shared, tier),
      new Sparks(layout, shared, particles),
      new Burst(layout.heart, shared),
      new GlowingBottles(layout, shared),
      new TubeLights(layout.tubes, shared),
      new MirrorBulbs(layout.mirrorBulbs),
      new Sunlight(layout, shared, quality),
    ];
    group.add(...objects);
    // the last three work on parts and lamps that belong to the baked set
    const parts = [
      ...objects,
      new Glassware(context, layout, shared),
      new PinkWave(context, layout.flask),
      new LiveLamps(context, layout, shared),
    ];

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment);
        uniforms.uPower.value *= moment.lamps;
        grade.saturation = SATURATION + 0.1 * moment.pink;
        grade.gain[1] = 1 - 0.03 * moment.pink;
        for (const part of parts) part.update(moment);
      },
    };
  },
};
