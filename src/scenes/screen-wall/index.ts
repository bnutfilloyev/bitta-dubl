import type { SceneDef } from '../../engine/types';
import { CAMERA, UPRIGHT_CAMERA } from './camera';
import { Covers } from './covers/covers';
import { driveAt } from './cues';
import { lightFloor } from './floor/floor-light';
import { FloorReflections } from './floor/reflections';
import { readLayout } from './layout';
import { momentOf } from './moment';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { SetLight } from './stage/set-light';
import { createSoftbox } from './stage/softbox';
import { StageLamps } from './stage/stage-lamps';
import { TurntableEdge } from './stage/turntable-edge';
import { Taxi } from './taxi/taxi';
import { LightTrails } from './traffic/light-trails';
import { WallProgramme } from './wall/programme';
import { Screens } from './wall/screens';

/**
 * A wall of 130 screens that show the covers of music videos and commercials. New pictures run over
 * it in waves, and the lacquer of a taxi and the wet floor mirror them. The headlights strike and
 * dim the wall for a moment. Then all screens become one picture behind the car, the cover of the
 * taxi commercial, and that turns into a street at night which streams past on both sides.
 */
export const screenWall: SceneDef = {
  id: 'screen-wall',
  length: 3.8,
  exposure: 1.2,
  grade: {
    saturation: 1.08,
    contrast: 1.18,
    lift: [0, 0, 0],
    gain: [1.02, 1, 1.01],
    bloom: 0.6,
    vignette: 0.58,
    grain: 0.05,
  },
  camera: CAMERA,
  uprightCamera: UPRIGHT_CAMERA,
  setup(context) {
    const { group, nodes, quality } = context;
    const layout = readLayout(context);
    const covers = new Covers(context);
    const programme = new WallProgramme(context, layout, covers);
    const shared = createSharedUniforms(context, layout, covers, programme);

    const screens = new Screens(layout.screens, shared);
    lightFloor(context, shared);
    const reflections = new FloorReflections(context, layout, shared);
    const taxi = new Taxi(context, layout, shared);
    const trails = new LightTrails(shared, quality.tier);
    const softbox = createSoftbox(layout, shared);
    const turntableEdge = new TurntableEdge(layout);
    const stageLamps = new StageLamps(layout, quality);
    const setLight = new SetLight(context);
    group.add(screens, reflections, taxi, softbox, turntableEdge, stageLamps, trails);
    // holds the baked softbox and turntable edge, which are live here
    nodes.bake_glow.removeFromParent();

    let driven = 0;
    return {
      update(frame) {
        driven += frame.dt * driveAt(frame.t);
        const moment = momentOf(frame, context, driven);
        covers.update();
        programme.update(moment);
        updateSharedUniforms(shared, moment, layout);
        taxi.update(moment);
        trails.update(moment);
        turntableEdge.update(moment);
        // these two take the colour of the wall
        stageLamps.update(moment, programme.light);
        setLight.update(moment, programme.light);
      },
      dispose() {
        covers.dispose();
      },
    };
  },
};
