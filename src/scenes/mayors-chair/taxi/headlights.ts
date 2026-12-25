import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { LightBeam } from '../../../effects/light-beam';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';
import { LIVE_LAMP, type SharedUniforms } from '../shared-uniforms';
import lensFragment from './headlight-lens.frag.glsl?raw';
import { dress, TaxiMaterial } from './taxi-material';
import { WetReflection } from './wet-reflection';

const BEAM_LENGTH = 5.2;
/** How far the headlights light up the ground and the walls, in metres. */
const REACH = 2.1;

/** Two headlights with their beams, their reflections on the wet ground and their light. */
export class Headlights extends THREE.Group {
  private readonly lens: TaxiMaterial;
  private readonly lamps: Headlight[];
  private readonly lampColor: THREE.Color;

  constructor({ group, anchors, unlitNodes, uniforms }: SceneContext, shared: SharedUniforms) {
    super();
    const { left_headlight: left, right_headlight: right, headlights_aim: aim } = anchors;
    const middle = left.clone().add(right).multiplyScalar(0.5);
    const direction = aim.clone().sub(middle).normalize();

    this.lens = new TaxiMaterial(lensFragment, shared);
    dress(unlitNodes.dyn_lens, this.lens);
    this.lamps = [
      new Headlight(left, direction, 0.95, uniforms.uEye.value, shared),
      new Headlight(right, direction, 1.03, uniforms.uEye.value, shared),
    ];
    this.add(...this.lamps);

    const inFront = middle.clone().addScaledVector(direction, 1.25).setY(0.45);
    const { x, y, z } = group.localToWorld(inFront);
    uniforms.uLampPosition.value[LIVE_LAMP.headlights].set(x, y, z, REACH);
    this.lampColor = uniforms.uLampColor.value[LIVE_LAMP.headlights];
  }

  update({ taxi, time, presence }: Moment) {
    const { headlights, glare } = taxi;
    this.lamps.forEach((lamp, i) => lamp.update(headlights[i] * presence, glare, time));
    const level = (headlights[0] + headlights[1]) / 2;
    this.lens.uniforms.uLit.value = level;
    this.lampColor.setRGB(3.4, 2.5, 1.35).multiplyScalar(level);
  }
}

class Headlight extends THREE.Group {
  private readonly beam: LightBeam;
  private readonly glow: Glow;
  private readonly reflection: WetReflection;

  constructor(
    lamp: THREE.Vector3,
    direction: THREE.Vector3,
    beamRadius: number,
    eye: THREE.Vector3,
    shared: SharedUniforms,
  ) {
    super();
    const ahead = (metres: number) => lamp.clone().addScaledVector(direction, metres);
    this.beam = new LightBeam({
      from: lamp,
      to: ahead(BEAM_LENGTH),
      startRadius: 0.085,
      endRadius: beamRadius,
      color: '#ffd596',
      intensity: 0.15,
      fade: 1.5,
      smoke: 0.95,
    });
    this.glow = new Glow(ahead(0.06), 1.35, '#ffcf8a', 0.62);
    this.reflection = new WetReflection(ahead(0.25), eye, shared);
    this.add(this.beam, this.glow, this.reflection);
  }

  update(level: number, glare: number, time: number) {
    this.beam.update(level * glare, time);
    this.glow.update(level * glare);
    this.reflection.update(level);
  }
}
