import { smoothstep } from '../../../engine/math';
import type { SetNode } from '../../../engine/types';
import type { Moment } from '../moment';
import backdrop from './backdrop.glsl?raw';

/** The painted courtyard behind the door goes through the day with the sun. */
export class Backdrop {
  private readonly sunrise = { value: 0 };
  private readonly dusk = { value: 0 };

  constructor({ mesh }: SetNode) {
    mesh.material.extend({
      key: 'little-house backdrop',
      uniforms: { uSunrise: this.sunrise, uDusk: this.dusk },
      declarations: backdrop,
      finish: 'light = paintSky(light);',
    });
  }

  update({ t, dusk }: Moment) {
    this.sunrise.value = smoothstep(0.15, 0.8, t);
    this.dusk.value = dusk;
  }
}
