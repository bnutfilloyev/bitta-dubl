import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { Quality } from '../../../engine/types';
import type { Cues } from '../cues';
import type { SharedUniforms } from '../shared-uniforms';
import { MistBeam } from './mist-beam';
import { RoadStreak } from './road-streak';

/** One headlight: the lamp itself, its flare in the lens, its beam and its streak on the road. */
export class Headlight extends THREE.Group {
  private readonly beam: MistBeam;
  private readonly streak: RoadStreak;
  private readonly lamp: Glow;
  private readonly flare: Glow;

  constructor(
    index: number,
    direction: THREE.Vector3,
    smoke: THREE.Texture,
    shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    super();
    const place = shared.uHeadlights.value[index];
    const inFront = (metres: number) => place.clone().addScaledVector(direction, metres);
    this.beam = new MistBeam(index, smoke, shared, tier);
    this.streak = new RoadStreak(place, shared);
    this.lamp = new Glow(inFront(0.05), 0.42, '#ffe9cc', 2.6);
    this.flare = new Glow(inFront(0.1), 2.3, '#ffd3a0', 0.34);
    this.add(this.beam, this.lamp, this.flare, this.streak);
  }

  /** `facing` is 1 when the camera looks straight into the beam. */
  update(level: number, facing: number, { beams, redShaft }: Cues['truck']) {
    this.beam.update(level * beams, redShaft);
    this.streak.update(level);
    this.lamp.update(level * (0.55 + 0.45 * facing));
    this.flare.update(level * (0.35 + 1.6 * facing ** 14));
  }
}
