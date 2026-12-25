import { clamp } from '../../engine/math';
import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { SceneDef } from '../../engine/types';
import { cuesAt } from './cues';
import { FloatingCap } from './floating-cap';
import { SunShaft } from './sun-shaft';
import { TryingOn } from './trying-on';
import { VanishingRoom } from './vanishing-room';

/**
 * A skullcap in a shaft of sunlight, in an old clay house. It rises from its table, and a wave runs
 * out from it that makes the whole room invisible. The button in the caption does the same: the
 * visitor puts the cap on for a few seconds.
 */
export const magicCap: SceneDef = {
  id: 'magic-cap',
  length: 3.4,
  exposure: 1.25,
  grade: {
    saturation: 1,
    contrast: 1.1,
    lift: [0.004, 0.002, 0],
    gain: [1.06, 1, 0.9],
    bloom: 0.95,
  },
  camera: [
    ARRIVAL,
    { t: 0.28, pos: [-2.2, -1.2, 1.9], look: [0.1, 6.4, 1.35], fov: 40 },
    { t: 0.54, pos: [-0.75, 3.7, 1.02], look: [0.02, 5.6, 0.84], fov: 33 },
    { t: 0.78, pos: [0.62, 4.35, 0.84], look: [0.06, 5.6, 0.96], fov: 36 },
    { t: 0.92, pos: [1.7, 2.7, 1.15], look: [0.75, 5.6, 1.06], fov: 40 },
    DEPARTURE,
  ],
  setup(context) {
    const { group, uniforms } = context;
    const sunShaft = new SunShaft(context);
    const cap = new FloatingCap(context);
    const room = new VanishingRoom(context);
    const tryingOn = new TryingOn();
    group.add(sunShaft, cap);

    return {
      action() {
        tryingOn.start();
      },
      update(frame) {
        const { t, dt, time, presence } = frame;
        tryingOn.update(dt);
        const cues = cuesAt(t, tryingOn.worn);
        sunShaft.update(clamp(uniforms.uPower.value) * cues.sun, presence, time);
        cap.update(cues.lift, frame);
        room.update(cues.vanishRadius);
      },
    };
  },
};
