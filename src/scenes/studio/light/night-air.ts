import * as THREE from 'three';
import { Dust } from '../../../effects/dust';
import { Glow } from '../../../effects/glow';
import { LightBeam } from '../../../effects/light-beam';
import { clamp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';

/** Light seen in the air: the moon through the window and the cone of the desk lamp. */
export class NightAir extends THREE.Group {
  private readonly moonbeam: LightBeam;
  private readonly lampCone: LightBeam;
  private readonly bulb: Glow;
  private readonly motes: Dust;

  constructor({ anchors, quality }: SceneContext) {
    super();
    const fromMoon = anchors.window.clone().sub(anchors.moon).normalize();
    const alongMoonlight = (distance: number) =>
      anchors.window.clone().addScaledVector(fromMoon, distance);
    const raised = new THREE.Vector3(0, 0.25, 0);
    this.moonbeam = new LightBeam({
      from: alongMoonlight(-0.35).add(raised),
      to: alongMoonlight(4.4).add(raised),
      startRadius: 0.66,
      endRadius: 1,
      color: '#6f9dff',
      intensity: 0.075,
      fade: 0.8,
      smoke: 0.85,
    });
    this.motes = new Dust({
      center: new THREE.Vector3(-1.4, 1.5, -5.6),
      size: new THREE.Vector3(5.4, 2.8, 4),
      count: Math.round(1300 * quality.particles),
      color: '#a9c6ff',
      pointSize: 2,
      ambient: 0.1,
      cone: { from: anchors.window, to: alongMoonlight(4.4), startRadius: 0.66, endRadius: 1 },
    });

    const lampAim = anchors.bulb_aim.clone().sub(anchors.bulb).normalize();
    const belowBulb = (distance: number) => anchors.bulb.clone().addScaledVector(lampAim, distance);
    this.lampCone = new LightBeam({
      from: belowBulb(0.02),
      to: belowBulb(0.62),
      startRadius: 0.075,
      endRadius: 0.46,
      color: '#ffa050',
      intensity: 0.16,
      fade: 1.1,
      smoke: 0.45,
    });
    this.bulb = new Glow(belowBulb(0.03), 0.62, '#ff9a48', 0.55);
    this.add(this.moonbeam, this.motes, this.lampCone, this.bulb);
  }

  /** The `room` cue dims the light in the air, but not the bulb itself. */
  update({ time, presence, power, room }: Moment) {
    const level = clamp(power * room);
    this.moonbeam.update(level * presence, time);
    this.motes.update(level * 1.2, time);
    this.lampCone.update(level, time);
    this.bulb.update(clamp(power));
  }
}
