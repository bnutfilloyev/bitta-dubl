import * as THREE from 'three';
import { lerp, smoothstep } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import { MISHAP } from '../cues';
import type { Moment } from '../moment';
import declarations from './pink-wave.glsl?raw';

/** A wave of pink that starts at the flask and repaints everything in the room. */
export class PinkWave {
  private readonly uniforms;
  /** colours the lamps of the room */
  private readonly tint: THREE.Color;

  constructor({ group, nodes, uniforms }: SceneContext, flask: THREE.Vector3) {
    this.tint = uniforms.uTint.value;
    const center = group.localToWorld(flask.clone().add(new THREE.Vector3(0, 0.3, 0)));
    this.uniforms = {
      uWaveCenter: { value: center },
      uWaveColor: { value: new THREE.Color() },
      uWaveRadius: { value: 0 },
      uWaveStrength: { value: 0 },
    };
    for (const { mesh } of Object.values(nodes)) {
      mesh.material.extend({
        key: 'laboratory wave',
        uniforms: this.uniforms,
        declarations,
        finish: 'light = repaint(light, vPositionWorld);',
      });
    }
  }

  /** The new colour is strong at first and calms down when the wave has passed. */
  update({ t, wave }: Moment) {
    const { uWaveColor, uWaveRadius, uWaveStrength } = this.uniforms;
    const calm = smoothstep(0.79, 0.9, t);
    uWaveRadius.value = wave;
    uWaveStrength.value = lerp(0.9, 0.46, calm) * smoothstep(MISHAP - 0.004, MISHAP + 0.012, t);
    uWaveColor.value.setRGB(lerp(1.32, 1.1, calm), lerp(0.062, 0.09, calm), lerp(0.46, 0.5, calm));
    this.tint.setRGB(1, 1 - 0.26 * calm, 1 - 0.02 * calm);
  }
}
