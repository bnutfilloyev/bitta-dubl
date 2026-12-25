import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { SceneDef } from '../../engine/types';
import { Blackboard } from './blackboard/blackboard';
import { ChalkDust } from './chalk/chalk-dust';
import { ChalkTrails } from './chalk/chalk-trails';
import { createCast } from './flight/cast';
import { FlyingDrawing } from './flight/flying-drawing';
import { PaperFlock } from './flock/paper-flock';
import { turnGlobe } from './globe';
import { Fixtures } from './light/fixtures';
import { RoomLamps } from './light/room-lamps';
import { SunShafts } from './light/sun-shafts';
import { Sunlight } from './light/sunlight';
import { SunlitMotes } from './light/sunlit-motes';
import { lightSurfaces } from './light/surfaces';
import { momentOf } from './moment';
import { TinSurgeon } from './tin-surgeon';

/**
 * A sunny classroom. The bell blinks and the lights go down. Chalk drawings leave the blackboard
 * and light the room: a rocket circles the pendant, a yellow bird lands on the head of a tin
 * surgeon, and he turns to the viewer. Then the sun comes back with a flock of paper planes, and
 * the rocket leads them out to the next set.
 */
export const classroom: SceneDef = {
  id: 'classroom',
  length: 3.4,
  exposure: 1.3,
  grade: {
    saturation: 1.04,
    contrast: 1.15,
    lift: [0.003, 0.002, 0.002],
    gain: [1.05, 1, 0.92],
    bloom: 0.72,
    vignette: 0.5,
  },
  camera: [
    ARRIVAL,
    { t: 0.28, pos: [-1.55, -1.1, 1.95], look: [1, 8, 1.78], fov: 42 },
    { t: 0.5, pos: [-0.4, 2.75, 1.58], look: [1.45, 9.5, 1.98], fov: 39 },
    { t: 0.7, pos: [0.52, 5.66, 1.4], look: [0.93, 7.4, 1.13], fov: 35 },
    { t: 0.86, pos: [1.25, 2.1, 1.8], look: [1.7, 8, 1.62], fov: 40 },
    DEPARTURE,
  ],
  setup(context) {
    const { group, nodes, info, uniforms } = context;
    const cast = createCast();
    const roles = Object.values(cast);

    const sunlight = new Sunlight(info);
    const lamps = new RoomLamps(context);
    const blackboard = new Blackboard(roles);
    lightSurfaces(context, sunlight, lamps, blackboard);

    const shafts = new SunShafts(context, sunlight);
    const motes = new SunlitMotes(context, sunlight);
    const fixtures = new Fixtures(context, lamps);
    const surgeon = new TinSurgeon(context, cast.rocket.path);
    const flock = new PaperFlock(context, sunlight);
    const dust = new ChalkDust(context, sunlight, roles);
    const trails = new ChalkTrails(roles);
    const drawings = roles.map((role, i) => new FlyingDrawing(role, i, uniforms.uTime));
    group.add(shafts, motes, fixtures, flock, dust, trails, ...drawings);

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        sunlight.update(moment);
        shafts.update(moment);
        motes.update(moment);

        lamps.startFrame();
        fixtures.update(moment);
        surgeon.update(moment);
        blackboard.update(moment);
        // after the surgeon has moved: the yellow bird sits on his head
        const { crown } = surgeon;
        for (const drawing of drawings) drawing.update(moment, crown, lamps);
        trails.update(moment);
        dust.update(moment);

        flock.update(moment);
        turnGlobe(nodes.dyn_globe, moment);
      },
    };
  },
};
