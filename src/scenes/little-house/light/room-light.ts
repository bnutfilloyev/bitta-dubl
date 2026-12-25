import { smoothstep } from '../../../engine/math';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { mixSunHue, mixTint } from './daylight';
import { sunSpotAt } from './sun-path';

/** The lamp was baked with little light and shines brighter in the film. */
const LAMP_WATTS = 15;

/** Moves the sun, lights the lamp and lets the shadows follow the boards that throw them. */
export class RoomLight {
  constructor(
    private readonly layout: Layout,
    private readonly shared: SharedUniforms,
  ) {}

  update(moment: Moment) {
    this.moveSun(moment);
    this.moveShadows(moment);
    this.lightLamp(moment);
  }

  private moveSun(moment: Moment) {
    const { uSunDirection, uSunColor, uPaleness, uTint } = this.shared;
    sunSpotAt(moment.t, uSunDirection.value).sub(this.layout.window.center).normalize();
    mixSunHue(uSunColor.value, moment).multiplyScalar(moment.sun);
    uPaleness.value = 0.75 * (1 - moment.day);
    mixTint(uTint.value, smoothstep(0.25, 0.85, moment.t), moment.dusk);
  }

  private moveShadows({ building }: Moment) {
    const { uStackMax, uStackShade, uWallShade, uRoofShade } = this.shared;
    const { min, max } = this.layout.stack;
    uStackMax.value.y = min.y + (max.y - min.y) * building.stack;
    uStackShade.value = smoothstep(0, 0.06, building.stack);
    uWallShade.value = building.walls;
    uRoofShade.value = building.roof;
  }

  private lightLamp({ lamp }: Moment) {
    const { uHouseLampColor, uLanternColor } = this.shared;
    uHouseLampColor.value
      .setRGB(1, 0.52, 0.19)
      .multiplyScalar((lamp * LAMP_WATTS) / this.layout.lampWatts);
    uLanternColor.value.setRGB(1, 0.56, 0.22).multiplyScalar(lamp * 2.6);
  }
}
