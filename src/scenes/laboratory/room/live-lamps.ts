import * as THREE from 'three';
import { lerp, smoothstep } from '../../../engine/math';
import type { SceneUniforms } from '../../../engine/scene-uniforms';
import type { SceneContext } from '../../../engine/types';
import { MISHAP } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';

const FLAME_COLOR = new THREE.Color(1, 0.42, 0.12);
const BACKLIGHT_COLOR = new THREE.Color(0.1, 0.42, 1);
const DRESS_COLOR = new THREE.Color(1, 0.4, 0.62);

/** From here on the third lamp belongs to the dress. The camera has left the bench behind. */
const DRESS_IN_VIEW = 0.885;

/** What a live lamp does at one moment. The position is in world space, the reach in metres. */
interface Lamp {
  position: THREE.Vector3;
  color: THREE.Color;
  reach: number;
  level: number;
}

/** The light that the potion, the heart and the flame throw on the baked room. */
export class LiveLamps {
  private readonly uniforms: SceneUniforms;
  private readonly positions;

  constructor(
    { group, uniforms }: SceneContext,
    { flask, heart, flame, dress }: Layout,
    private readonly shared: SharedUniforms,
  ) {
    this.uniforms = uniforms;
    const near = (point: THREE.Vector3, x: number, y: number, z: number) =>
      group.localToWorld(new THREE.Vector3(x, y, z).add(point));
    this.positions = {
      potion: near(flask, 0, 0.17, 0.1),
      heart: near(heart, 0, 0, 0.12),
      flame: near(flame, 0, 0.06, 0.06),
      backlight: group.localToWorld(new THREE.Vector3(2.1, 2.3, -5.4)),
      dress: near(dress, -0.19, 1.29, 0.65),
    };
  }

  update(moment: Moment) {
    const { uLampPosition, uLampColor } = this.uniforms;
    const afterglow = smoothstep(MISHAP + 0.02, 0.86, moment.t);
    const lamps = [
      this.potionLamp(moment),
      this.heartLamp(moment, afterglow),
      this.thirdLamp(moment, afterglow),
    ];
    lamps.forEach(({ position: { x, y, z }, color, reach, level }, i) => {
      uLampPosition.value[i].set(x, y, z, reach);
      uLampColor.value[i].copy(color).multiplyScalar(level);
    });
  }

  private potionLamp({ presence, rise, boil, breath, pink, flash }: Moment): Lamp {
    const steady = (0.6 + 0.65 * rise + 0.55 * boil) * breath * lerp(1, 1.5, pink);
    return {
      position: this.positions.potion,
      color: this.shared.uPotionColor.value,
      reach: 1.12 + 0.3 * boil + 0.3 * pink,
      level: steady * presence + flash * 2.6,
    };
  }

  private heartLamp({ presence, heart, beat, burst, flash }: Moment, afterglow: number): Lamp {
    const alive = 0.85 * (heart + beat) * (1 - burst);
    return {
      position: this.positions.heart,
      color: this.shared.uPotionColor.value,
      reach: 2.1 + 1.2 * afterglow,
      level: (alive + 0.85 * afterglow + 3 * flash) * presence,
    };
  }

  /** A set has three live lamps, so this one serves three places, one after the other. */
  private thirdLamp({ t, time, presence }: Moment, afterglow: number): Lamp {
    const { flame, backlight, dress } = this.positions;
    if (t > DRESS_IN_VIEW) {
      const level = 1.9 * smoothstep(0.89, 0.96, t) * presence;
      return { position: dress, color: DRESS_COLOR, reach: 1.5, level };
    }
    if (t > MISHAP) {
      const level = 3.4 * afterglow * (1 - smoothstep(0.86, DRESS_IN_VIEW, t)) * presence;
      return { position: backlight, color: BACKLIGHT_COLOR, reach: 2.6, level };
    }
    const flicker = 0.9 + 0.1 * Math.sin(time * 23);
    const level = 1.5 * (1 - smoothstep(0.66, MISHAP - 0.003, t)) * flicker * presence;
    return { position: flame, color: FLAME_COLOR, reach: 0.34, level };
  }
}
