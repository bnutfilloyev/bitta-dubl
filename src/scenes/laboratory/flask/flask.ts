import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { clamp, lerp, smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import { MISHAP } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { FlaskBubbles } from './flask-bubbles';
import { Potion } from './potion';

/** What moves inside the flask. Heights are in metres above its floor. */
export type FlaskUniforms = SharedUniforms & ReturnType<typeof createFlaskUniforms>;

const createFlaskUniforms = () => ({
  uLevel: { value: 0 },
  uBoil: { value: 0 },
  /** grows faster while it boils, so the bubbles that follow it never sink */
  uClimbed: { value: 0 },
  uIntensity: { value: 0 },
  uSwirl: { value: 0 },
});

/** The potion in the flask, its bubbles, and its light on the air around it. */
export class Flask extends THREE.Group {
  private readonly uniforms: FlaskUniforms;
  private readonly glow: Glow;

  constructor(layout: Layout, shared: SharedUniforms, quality: Quality) {
    super();
    this.uniforms = { ...shared, ...createFlaskUniforms() };
    this.glow = new Glow(new THREE.Vector3(0, 0.15, -0.12), 1.25, '#ffffff', 0.17);
    this.glow.renderOrder = 1;
    this.add(
      new Potion(layout, this.uniforms, quality.tier),
      new FlaskBubbles(this.uniforms, quality.particles),
      this.glow,
    );
    this.position.copy(layout.flask);
  }

  update({ t, dt, time, presence, rise, boil, breath, flash }: Moment) {
    const { uLevel, uBoil, uClimbed, uIntensity, uSwirl, uPotionColor } = this.uniforms;
    uLevel.value = potionLevel(t);
    uBoil.value = clamp(0.18 * rise + boil * (1 - 0.55 * smoothstep(0.76, 0.9, t)));
    uClimbed.value += dt * (0.55 + 0.9 * uBoil.value);
    uIntensity.value = (0.8 + 0.25 * rise + 0.15 * boil) * breath + flash * 1.1;
    // scrolling stirs the potion
    uSwirl.value = time * 0.32 + t * 9;
    this.glow.color.copy(uPotionColor.value);
    this.glow.update((0.2 + 0.1 * rise + 0.22 * boil) * breath * presence);
  }
}

/** The potion climbs slowly, boils up into the neck, and sinks when the heart has burst. */
function potionLevel(t: number) {
  const climbing = lerp(0.215, 0.305, smoothstep(0, 0.42, t));
  const boiling = lerp(climbing, 0.456, smoothstep(0.43, 0.515, t));
  return boiling - 0.175 * smoothstep(MISHAP, 0.82, t);
}
