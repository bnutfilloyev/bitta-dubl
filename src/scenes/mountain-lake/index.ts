import type { SceneDef } from '../../engine/types';
import { Mist } from './air/mist';
import { farSnow, snowInBeams } from './air/snow';
import { CAMERA, UPRIGHT_CAMERA } from './camera';
import { Deer } from './deer/deer';
import { relightSet } from './light/relit-set';
import { momentOf } from './moment';
import { growGrass } from './plants/grass';
import { growLeaves } from './plants/leaves';
import { dressTwigs } from './plants/twigs';
import { Scarf } from './scarf/scarf';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { Truck } from './truck/truck';
import { Lake } from './water/lake';
import { loadPainting } from './water/painting';
import { WetRoad } from './water/wet-road';

/** Radians per second. */
const FAN_SPEED = 7.5;

/**
 * A mountain lake on a film stage. A red scarf streams from a young poplar. Dusk falls, the
 * headlights of a truck strike through the mist and the cloth glows red from behind. With the dawn
 * a deer lifts its head on the far shore. Then the scarf comes loose and flies to the next set.
 */
export const mountainLake: SceneDef = {
  id: 'mountain-lake',
  length: 3.8,
  exposure: 1.12,
  grade: {
    saturation: 1.05,
    contrast: 1.21,
    lift: [0, 0, 0.003],
    gain: [0.98, 1, 1.05],
    bloom: 0.9,
    vignette: 0.5,
    grain: 0.055,
  },
  camera: CAMERA,
  uprightCamera: UPRIGHT_CAMERA,
  setup(context) {
    const { group, nodes, anchors, quality, uniforms } = context;
    const shared = createSharedUniforms(context);
    const painting = loadPainting(context);
    relightSet(context, shared);

    dressTwigs(context, shared);
    void growLeaves(context, shared).then((leaves) => group.add(leaves));
    void growGrass(context, shared).then((grass) => group.add(grass));
    const lake = new Lake(context, painting, shared);
    const road = new WetRoad(painting, shared);
    const deer = new Deer(context, shared);
    const truck = new Truck(context, painting, shared);
    const mist = new Mist(shared, quality.tier);
    const snow = [farSnow(shared, quality.particles), snowInBeams(shared, quality.particles)];
    const scarf = new Scarf(context, shared);
    group.add(lake, road, deer, truck, mist, ...snow, scarf);
    const fanAxis = anchors.fan_axis.clone().normalize();

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment);
        // the lamps of the set go down with the daylight, the headlights do not
        uniforms.uPower.value *= moment.daylight;

        nodes.dyn_fan.quaternion.setFromAxisAngle(fanAxis, moment.windTime * FAN_SPEED);
        truck.update(moment);
        scarf.update(moment);
        deer.update(moment);
        snow.forEach((flakes) => flakes.update(moment.presence));
      },
    };
  },
};
