import { Glow } from '../../effects/glow';
import { fromBlender } from '../../engine/ring';
import type { SceneDef } from '../../engine/types';
import { repairBackWall } from './back-wall';
import { UPRIGHT_CAMERA } from './camera';
import { EmberPath } from './fire/ember-path';
import { EmberRiver } from './fire/ember-river';
import { EscapingFire } from './fire/escaping-fire';
import { readLayout } from './layout';
import { BakedLights } from './light/baked-lights';
import { NightAir } from './light/night-air';
import { RoomLight } from './light/room-light';
import { momentOf } from './moment';
import { DeskReflection } from './monitors/desk-reflection';
import { createMonitors } from './monitors/monitor';
import { ChalkBoard } from './paper/chalk-board';
import { ScriptPages } from './paper/script-pages';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';

/** From the foot of the tripod to the red lamp on the camera. */
const TRIPOD_TO_RECORD_LAMP = fromBlender([-0.034, -0.142, 1.488]);

/**
 * An editing room at night. Four monitors strike one after another: a pulse that calms down, a
 * chalk line, a flashlight in the fog, fire. Then the fire leaves the glass, the handwriting on
 * the pages starts to glow, and a river of embers carries it away to the next set.
 */
export const studio: SceneDef = {
  id: 'studio',
  length: 3.6,
  exposure: 1.35,
  grade: {
    saturation: 1.02,
    contrast: 1.08,
    lift: [0, 0.003, 0.005],
    gain: [1, 1, 1],
    bloom: 0.9,
    vignette: 0.58,
  },
  uprightCamera: UPRIGHT_CAMERA,
  setup(context) {
    const { group, nodes, anchors, quality, uniforms, camera } = context;
    repairBackWall(nodes.bake_env);
    const layout = readLayout(context);
    const fireTube = layout.tubes[3];
    const shared = createSharedUniforms(context);
    const path = new EmberPath(fireTube);

    const bakedLights = new BakedLights(context, layout.lightRanges, path);
    const roomLight = new RoomLight(layout);
    const air = new NightAir(context);
    const recordLamp = new Glow(
      anchors.camcorder.clone().add(TRIPOD_TO_RECORD_LAMP),
      0.1,
      '#ff1408',
      1.6,
    );
    const monitors = createMonitors(layout.tubes, shared, quality.tier);
    const reflection = new DeskReflection(layout, shared);
    const board = new ChalkBoard(layout.board, roomLight, shared, quality.tier);
    const pages = new ScriptPages(layout, roomLight, shared, quality.tier);
    const fire = new EscapingFire(fireTube, shared, quality.tier);
    const river = new EmberRiver(path, layout, shared, quality);
    group.add(air, recordLamp, ...monitors, reflection, board, pages, fire, river);

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment);
        uniforms.uPower.value *= moment.room;

        bakedLights.update(moment);
        roomLight.update(moment);
        air.update(moment);
        const blink = Math.sin(moment.time * 4.2) > -0.2 ? 1 : 0.06;
        recordLamp.update(moment.presence * blink);

        monitors.forEach((monitor) => monitor.update(moment));
        reflection.update(moment);
        pages.update(moment);
        fire.update(moment, camera);
        river.update(moment, camera);
      },
    };
  },
};
