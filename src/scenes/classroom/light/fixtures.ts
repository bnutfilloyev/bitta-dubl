import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { plateau, smoothstep } from '../../../engine/math';
import { fromBlender } from '../../../engine/ring';
import type { SceneContext, SetNode } from '../../../engine/types';
import type { Moment } from '../moment';
import type { RoomLamps } from './room-lamps';

const SURGICAL_LIGHT = new THREE.Color(7, 6.9, 6.6);
const PENDANT_LIGHT = new THREE.Color(6.2, 3.6, 1.55);
const BELL_LIGHT = new THREE.Color(9, 0.45, 0.18);

/** From the film lamp behind the windows to its lens, half a metre. */
const TO_SUN_LENS = fromBlender([3.05, -0.85, -2.35]).setLength(0.5);

/** The lamps that belong to the set: school bell, pendant, surgical lamp and the lamp outside. */
export class Fixtures extends THREE.Group {
  private readonly pendant: SetNode;
  /** the bulb of the pendant, seen from where it hangs */
  private readonly bulb: THREE.Vector3;
  private readonly bell: THREE.Vector3;
  private readonly surgicalLamp: THREE.Vector3;
  private readonly bellGlow: Glow;
  private readonly surgicalGlow: Glow;
  private readonly sunGlow: Glow;
  private readonly bulbGlow: Glow;

  constructor(
    { anchors, nodes }: SceneContext,
    private readonly lamps: RoomLamps,
  ) {
    super();
    this.pendant = nodes.dyn_lamp;
    this.bulb = anchors.pendant_bulb.clone().sub(this.pendant.position);
    this.bell = anchors.bell;
    this.surgicalLamp = anchors.surgical_lamp;
    this.bellGlow = new Glow(this.bell, 0.95, '#ff2a14', 1);
    this.surgicalGlow = new Glow(this.surgicalLamp, 0.36, '#dfeaff', 0.3);
    this.sunGlow = new Glow(anchors.sun_lamp.clone().add(TO_SUN_LENS), 2.6, '#ffc682', 0.8);
    this.bulbGlow = new Glow(this.bulb, 0.6, '#ffc070', 0.4);
    for (const glow of [this.bellGlow, this.surgicalGlow, this.sunGlow]) glow.renderOrder = 9;
    this.add(this.bellGlow, this.surgicalGlow, this.sunGlow);
    this.pendant.add(this.bulbGlow);
  }

  update(moment: Moment) {
    const { t, airLevel, darkness } = moment;
    this.ringBell(moment);
    this.swingPendant(moment);
    this.surgicalGlow.update(airLevel * (1 + 1.2 * darkness));
    this.sunGlow.update(airLevel * (1 - smoothstep(0.2, 0.4, t) * 0.7) * (1 - darkness));

    const aboveLamp = this.surgicalLamp.clone();
    aboveLamp.y += 0.02;
    this.lamps.light('surgical lamp', {
      position: aboveLamp,
      reach: 0.55,
      color: SURGICAL_LIGHT,
      level: darkness,
    });
  }

  /** Its lamp blinks before the lights go down. */
  private ringBell({ t, time, presence }: Moment) {
    const blink = Math.sin(time * 15) > -0.1 ? 1 : 0.12;
    const level = bellAt(t) * presence * blink;
    this.bellGlow.update(level * 1.5);
    this.lamps.light('bell or bicycle', {
      position: this.bell,
      reach: 0.85,
      color: BELL_LIGHT,
      level,
    });
  }

  /** The rocket passes close by, and its draught swings the pendant. */
  private swingPendant({ t, time, airLevel, darkness }: Moment) {
    const { pendant, lamps } = this;
    const swing = plateau(t, 0.44, 0.475, 0.55, 0.78);
    pendant.rotation.set(
      swing * 0.17 * Math.sin(time * 2.5),
      0,
      swing * 0.22 * Math.cos(time * 2.5 + 0.4),
    );
    this.bulbGlow.update(airLevel * (1 + 0.5 * darkness));
    lamps.turnPendant(pendant.quaternion);
    lamps.light('pendant', {
      position: this.bulb.clone().applyQuaternion(pendant.quaternion).add(pendant.position),
      reach: 1.7,
      color: PENDANT_LIGHT,
      level: darkness,
    });
  }
}

/** 0..1, how brightly the lamp of the school bell blinks. */
export const bellAt = (t: number) => plateau(t, 0.283, 0.295, 0.4, 0.43);
