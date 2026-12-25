import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { nextTo } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { Headlights } from './headlights';
import { Radio } from './radio';
import signFragment from './sign.frag.glsl?raw';
import { dress, TaxiMaterial } from './taxi-material';
import windowsFragment from './windows.frag.glsl?raw';

/** The old taxi in the lane. Its sign, the radio and the headlights wake up one after the other. */
export class Taxi extends THREE.Group {
  private readonly sign: TaxiMaterial;
  private readonly signGlow: Glow;
  private readonly windows: TaxiMaterial;
  private readonly dashboardGlow: Glow;
  private readonly radio: Radio;
  private readonly headlights: Headlights;

  /** `star` is the world position of the star, which is mirrored in the windows. */
  constructor(context: SceneContext, star: THREE.Vector3, shared: SharedUniforms) {
    super();
    const { anchors, unlitNodes } = context;
    this.sign = new TaxiMaterial(signFragment, shared);
    this.windows = new TaxiMaterial(
      windowsFragment,
      { ...shared, uStar: { value: star }, uStarlight: { value: 0 } },
      { transparent: true, depthWrite: false },
    );
    dress(unlitNodes.dyn_sign, this.sign);
    dress(unlitNodes.dyn_glass, this.windows);
    this.signGlow = new Glow(nextTo(anchors.taxi_sign, 0, 0.02, 0.08), 1.5, '#ffab38', 0.42);
    this.dashboardGlow = new Glow(nextTo(anchors.dashboard, 0, 0.06, 0), 0.36, '#ffb050', 0.22);
    this.radio = new Radio(anchors);
    this.headlights = new Headlights(context, shared);
    this.add(this.signGlow, this.dashboardGlow, this.radio, this.headlights);
  }

  update(moment: Moment) {
    const { taxi, star, presence } = moment;
    this.sign.uniforms.uLit.value = taxi.sign;
    this.signGlow.update(taxi.sign * presence);
    this.windows.uniforms.uLit.value = taxi.radio;
    this.windows.uniforms.uStarlight.value = star.light;
    this.dashboardGlow.update(taxi.radio * presence);
    this.radio.update(moment);
    this.headlights.update(moment);
  }
}
