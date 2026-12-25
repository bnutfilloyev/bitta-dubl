import * as THREE from 'three';
import { Dust } from '../../../effects/dust';
import { LightBeam } from '../../../effects/light-beam';
import { clamp, smoothstep } from '../../../engine/math';
import type { SceneContext, SetNode } from '../../../engine/types';
import type { Moment } from '../moment';

const FLAG_TAKEN_AWAY = new THREE.Vector3(1.9, 1.5, 0.3);

/** The film lamp at the right: its beam, the flying sand that catches it, and its black flag. */
export class KeyLamp extends THREE.Group {
  private readonly motes: Dust;
  private readonly beam: LightBeam;
  private readonly flag: SetNode;
  private readonly flagPlace: THREE.Vector3;

  constructor({ nodes, anchors, quality }: SceneContext) {
    super();
    const { key_lamp: lamp, key_lamp_aim: aim } = anchors;
    this.motes = new Dust({
      center: new THREE.Vector3(-0.4, 1.2, -4.2),
      size: new THREE.Vector3(9, 2.6, 8),
      count: Math.round(1500 * quality.particles),
      color: '#ffd27a',
      pointSize: 2,
      ambient: 0.5,
      drift: new THREE.Vector3(2.6, 0.1, 0.1),
    });
    this.beam = new LightBeam({
      from: lamp,
      to: lamp.clone().lerp(aim, 1.05),
      startRadius: 0.26,
      endRadius: 2.5,
      color: '#ffcf5a',
      intensity: 0.085,
      fade: 1.1,
      smoke: 0.95,
    });
    this.flag = nodes.dyn_cutter;
    this.flagPlace = this.flag.position.clone();
    this.add(this.motes, this.beam);
  }

  update({ t, time, presence, power, gust }: Moment) {
    this.motes.update(presence * (0.35 + 0.65 * gust) * 0.8, time);
    this.beam.update(clamp(power) * presence, time);

    // it would hang in the picture when the camera is inside the set
    const away = smoothstep(0.1, 0.22, t);
    this.flag.visible = away < 0.999;
    this.flag.position.copy(this.flagPlace).addScaledVector(FLAG_TAKEN_AWAY, away);
    this.flag.rotation.z = -0.7 * away;
  }
}
