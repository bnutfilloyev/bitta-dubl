import type { SceneDef } from '../../engine/types';
import { BrokenPane } from './dial/broken-pane';
import { Dial } from './dial/dial';
import { HatLamp } from './hat-lamp';
import { Lanterns } from './lanterns/lanterns';
import { Clock } from './mechanism/clock';
import { momentOf } from './moment';
import { FallingSnow } from './snow/snow';
import { StageLamps } from './stage-lamps';
import { Haze } from './sun/haze';
import { SunMask } from './sun/sun-mask';
import { LiveLight } from './surfaces/live-light';

/**
 * Inside a tower clock, behind its dial. Scroll drives the wheels, and the turning wheels cut the
 * sun into shafts. Dusk falls, seven lanterns catch one after the other and each warms a seventh of
 * the frozen rim. When the ring closes, the sun burns through and floods the room with gold.
 */
export const clockwork: SceneDef = {
  id: 'clockwork',
  length: 3.6,
  exposure: 1.16,
  grade: {
    saturation: 1.1,
    contrast: 1.2,
    lift: [0, 0.002, 0.004],
    gain: [1.02, 1, 0.99],
    bloom: 0.55,
    vignette: 0.6,
    grain: 0.05,
  },
  setup(context) {
    const { group } = context;
    const sun = new SunMask(context);
    const haze = new Haze(context, sun.uniforms);
    const dial = new Dial(context, sun.sunPosition);
    const snow = new FallingSnow(context, sun.uniforms);
    const brokenPane = new BrokenPane(context);
    const lanterns = new Lanterns(context);
    const stageLamps = new StageLamps(context);
    const hatLamp = new HatLamp(context);
    const liveLight = new LiveLight(context, sun.uniforms, lanterns.lights);
    const clock = new Clock(context);
    group.add(clock, haze, dial, brokenPane, snow, lanterns, stageLamps);

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        clock.update(moment);
        // the haze, the dial and the snow read the sun of this frame
        sun.update(moment);
        haze.update(moment);
        dial.update(moment);
        brokenPane.update(moment);
        snow.update(moment);
        lanterns.update(moment);
        stageLamps.update(moment);
        hatLamp.update(moment);
        liveLight.update(moment);
      },
      dispose() {
        sun.dispose();
        haze.dispose();
        dial.dispose();
      },
    };
  },
};
