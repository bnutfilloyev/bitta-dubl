import type { SceneDef } from '../../engine/types';
import { CAMERA, UPRIGHT_CAMERA } from './camera';
import { measureCloth } from './chairs/canvas-backs';
import { ClothDust } from './chairs/cloth-dust';
import { PaintedNames } from './chairs/painted-names';
import { Flares } from './lamps/flares';
import { LampHaze } from './lamps/lamp-haze';
import { createLampHeads } from './lamps/lamp-heads';
import { Motes } from './lamps/motes';
import { SwingingLamps } from './lamps/swinging-lamps';
import { readLayout } from './layout';
import { BakedLayers } from './light/baked-layers';
import { createDoorLight } from './light/door-light';
import { NearLights } from './light/near-lights';
import { momentOf } from './moment';
import { EffectsMonitor } from './monitor/effects-monitor';
import { createFilmStrips } from './props/film-strips';
import { createMirror } from './props/make-up-mirror';
import { TeaSteam } from './props/tea-steam';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';

/**
 * A film studio in the evening. Nine work lamps strike from left to right, and each brings a chair,
 * its tools and a name out of the dark. All nine come up for a group picture and go out. Then only
 * the light from the centre of the stage is left: it lays the shadow of a tenth chair on the floor.
 */
export const crew: SceneDef = {
  id: 'crew',
  length: 4.6,
  exposure: 1.38,
  grade: {
    saturation: 1.1,
    contrast: 1.17,
    lift: [0.001, 0.001, 0.003],
    gain: [1.03, 1, 0.94],
    bloom: 0.85,
    vignette: 0.5,
  },
  camera: CAMERA,
  uprightCamera: UPRIGHT_CAMERA,
  setup(context) {
    const { group, nodes, anchors, quality } = context;
    const layout = readLayout(context);
    const shared = createSharedUniforms(context);
    measureCloth(nodes.bake_canvas, layout.chairs);

    const bakedLayers = new BakedLayers(context, layout, shared);
    const nearLights = new NearLights(context, layout);
    const doorLight = createDoorLight(anchors.door);
    const lamps = new SwingingLamps(group, layout.chairs);
    const lampHeads = createLampHeads(layout, lamps, shared, quality.tier);
    const haze = new LampHaze(lamps, shared, quality.tier);
    const flares = new Flares(layout);
    const names = new PaintedNames(context, layout, shared);
    const clothDust = new ClothDust(layout, shared, quality);
    const motes = new Motes(layout, shared, quality);
    const mirror = createMirror(layout, shared);
    const filmStrips = createFilmStrips(layout, shared);
    const monitor = new EffectsMonitor(layout, shared);
    const steam = new TeaSteam(layout, shared);
    group.add(doorLight, ...lampHeads, haze, flares, names, clothDust, motes);
    group.add(mirror, filmStrips, monitor, steam);

    return {
      update(frame) {
        const moment = momentOf(frame);
        updateSharedUniforms(shared, moment);
        bakedLayers.update(moment);
        nearLights.update(moment);
        doorLight.update(moment.evening * moment.presence, moment.time);
        lamps.update(moment);
        haze.update(moment);
        flares.update(moment);
        names.update(moment);
        clothDust.update(moment);
        motes.update(moment);
        monitor.update(moment);
        steam.update(moment);
      },
    };
  },
};
