import * as THREE from 'three';
import { LightBeam } from '../../../effects/light-beam';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import { COLD_LIGHT } from '../daylight';
import type { Moment } from '../moment';
import { BlownSnow } from '../snow/snow';

const GOLD = new THREE.Color('#ffb860');

/** What comes in through the hole in the dial: light from the open sky and blown snow. */
export class BrokenPane extends THREE.Group {
  private readonly beam: LightBeam;
  private readonly snow: BlownSnow;

  constructor(context: SceneContext) {
    super();
    const { broken_pane: pane, shaft_end: landing } = context.anchors;
    this.beam = new LightBeam({
      from: pane,
      to: landing,
      startRadius: 0.2,
      endRadius: 0.9,
      color: COLD_LIGHT,
      intensity: 0.04,
      fade: 0.7,
      smoke: 0.9,
    });
    this.snow = new BlownSnow(context, pane, landing);
    this.add(this.beam, this.snow);
  }

  update(moment: Moment) {
    const { t, time, airLevel, dusk, gold } = moment;
    this.beam.color.lerpColors(COLD_LIGHT, GOLD, gold);
    // the scroll drives the smoke like everything else in the tower
    this.beam.update(airLevel * lerp(1, 0.5, dusk), t * 60 + time * 0.4);
    this.snow.update(moment);
  }
}
