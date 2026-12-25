import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { Glow } from '../../../effects/glow';
import type { SceneContext } from '../../../engine/types';
import vertexShader from '../../../shaders/uv.vert.glsl?raw';
import { nextTo } from '../layout';
import type { Moment } from '../moment';
import fragmentShader from './radio-dial.frag.glsl?raw';

/** The radio on the bonnet of the taxi: a lit scale with a needle that looks for a station. */
export class Radio extends THREE.Group {
  private readonly dial: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly dialGlow: Glow;
  private readonly glow: Glow;

  constructor({ radio, radio_dial: dial, radio_dial_aim: aim }: SceneContext['anchors']) {
    super();
    this.dial = new THREE.Mesh(
      new THREE.PlaneGeometry(0.175, 0.058),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { uLevel: { value: 0 }, uNeedle: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.dial.position.copy(dial);
    this.dial.lookAt(aim);
    this.dialGlow = new Glow(nextTo(dial, 0, 0.01, 0.05), 0.5, '#ff9c3c', 0.42);
    this.glow = new Glow(nextTo(radio, 0, 0.12, 0), 0.9, '#ff9a3a', 0.34);
    this.add(this.dial, this.dialGlow, this.glow);
  }

  update({ t, time, taxi, presence }: Moment) {
    const level = taxi.radio * presence;
    const { uLevel, uNeedle } = this.dial.material.uniforms;
    uLevel.value = level;
    uNeedle.value = 0.5 + 0.36 * Math.sin(t * 21) + 0.01 * Math.sin(time * 9);
    this.dialGlow.update(level);
    this.glow.update(level);
  }
}
