import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { lerp } from '../../../engine/math';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { mixSunHue } from './daylight';
import fragmentShader from './window-sky.frag.glsl?raw';
import vertexShader from './window-sky.vert.glsl?raw';

const NIGHT_SKY = new THREE.Color(0.026, 0.058, 0.14);
const NIGHT_GLOW = new THREE.Color(0.1, 0.22, 0.5);

/** The bright sky behind the bars of the window, and the glow around them. */
export class WindowSky extends THREE.Group {
  private readonly color = new THREE.Color();
  private readonly glow: Glow;

  constructor(window: THREE.Vector3, { uWindow, uEye, uPower, uWorldToSet }: SharedUniforms) {
    super();
    const sky = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.6),
      new THREE.ShaderMaterial({
        uniforms: { uWindow, uEye, uPower, uWorldToSet, uColor: { value: this.color } },
        vertexShader,
        fragmentShader,
      }),
    );
    sky.position.copy(window).add(new THREE.Vector3(0.35, 0, -0.5));
    sky.frustumCulled = false;
    this.glow = new Glow(window.clone().add(new THREE.Vector3(0, 0, 0.12)), 3, '#ffffff', 0.16);
    this.add(sky, this.glow);
  }

  update(moment: Moment) {
    const { day, dusk, airLevel } = moment;
    mixSunHue(this.color, moment)
      .multiplyScalar(lerp(0.62, 0.78, day))
      .lerp(NIGHT_SKY, dusk);
    mixSunHue(this.glow.color, moment).lerp(NIGHT_GLOW, dusk);
    this.glow.update(airLevel * lerp(1, 0.45, dusk));
  }
}
