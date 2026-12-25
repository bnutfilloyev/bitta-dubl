import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { SceneDef } from '../../engine/types';
import { FloatingChair } from './chair/floating-chair';
import { wakeCityCloth } from './city/city-cloth';
import { CityLights } from './city/city-lights';
import { Confetti } from './confetti/confetti';
import { NightLamps } from './lamps/night-lamps';
import { WorkLamp } from './lamps/work-lamp';
import { readLayout } from './layout';
import { momentOf } from './moment';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { NightSky } from './sky/night-sky';
import { Spotlight } from './spotlight';
import { Star } from './star/star';
import { Street } from './street/street';
import { WaveSparks } from './street/wave-sparks';
import { Taxi } from './taxi/taxi';
import { Telephones } from './telephones';
import { Wires } from './wires/wires';

/**
 * A night of miracles in an old lane. The taxi wakes up. A green star crosses the sky and hits the
 * chair, and from there a wave of wet paint rolls over the lane with a burning edge. The city
 * lights up window by window, a green veil opens in the sky, sparks run along the wires and three
 * telephones ring. The chair floats up and turns to us under a spotlight, in green and gold
 * confetti. Then the night calms down.
 */
export const mayorsChair: SceneDef = {
  id: 'mayors-chair',
  length: 3.5,
  exposure: 1.2,
  grade: {
    saturation: 1.08,
    contrast: 1.2,
    lift: [0, 0.002, 0.001],
    gain: [1.04, 1.01, 0.91],
    bloom: 0.82,
  },
  camera: [
    ARRIVAL,
    { t: 0.235, pos: [-1.35, -0.9, 1.45], look: [-2.35, 6, 1.35], fov: 40 },
    { t: 0.37, pos: [-0.2, 0.9, 1.4], look: [1.9, 6.2, 1.75], fov: 42 },
    { t: 0.57, pos: [0.3, 1.95, 1.08], look: [1.5, 6.2, 0.98], fov: 40.5 },
    { t: 0.74, pos: [1.15, 1.85, 1.24], look: [1.3, 6, 1.08], fov: 42 },
    { t: 0.88, pos: [2, 0.4, 1.75], look: [1.35, 7, 1.75], fov: 44 },
    DEPARTURE,
  ],
  setup(context) {
    const { group, nodes, renderer } = context;
    const layout = readLayout(context);
    const shared = createSharedUniforms(context, layout);

    const nightLamps = new NightLamps(context, shared);
    const star = new Star(context, layout, shared);
    const taxi = new Taxi(context, star.worldPosition, shared);
    const chair = new FloatingChair(context, layout, shared);
    const street = new Street(context, chair.shadow, shared);
    const waveSparks = new WaveSparks(context, shared);
    const cityLights = new CityLights(layout, shared);
    wakeCityCloth(nodes.bake_drop, shared);
    const sky = new NightSky(shared);
    const wires = new Wires(context, layout, shared);
    const telephones = new Telephones(context);
    const spotlight = new Spotlight(context);
    const confetti = new Confetti(context, shared);
    const workLamp = new WorkLamp();
    group.add(nightLamps, taxi, star, waveSparks, cityLights, sky, wires);
    group.add(spotlight, confetti, workLamp);

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment, renderer.getPixelRatio());
        nightLamps.update(moment);
        workLamp.update(moment);
        star.update(moment);
        taxi.update(moment);
        waveSparks.update(moment.wave.sparks * moment.presence);
        cityLights.update(moment);
        sky.update(moment);
        wires.update(moment);
        telephones.update(moment);
        chair.update(moment);
        street.update(moment);
        spotlight.update(moment);
        confetti.update(moment);
      },
    };
  },
};
