import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import uvVertex from '../../../shaders/uv.vert.glsl?raw';
import { MONITOR_CHAIR, strikesAt } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import screenFragment from './screen.frag.glsl?raw';
import { createWireframeCap } from './wireframe-cap';

/** The computer of the visual effects: a skullcap grows on it as a wireframe and turns. */
export class EffectsMonitor extends THREE.Group {
  private readonly uniforms;

  constructor({ monitor }: Layout, { uTime, uPower }: SharedUniforms) {
    super();
    const { center, right, facing, width, height } = monitor;
    this.uniforms = { uTime, uPower, uLevel: { value: 0 }, uGrowth: { value: 0 } };
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: uvVertex,
        fragmentShader: screenFragment,
      }),
    );
    const up = new THREE.Vector3().crossVectors(facing, right);
    this.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, facing));
    this.position.copy(center);
    this.add(screen, createWireframeCap(this.uniforms));
  }

  update({ t, monitor }: Moment) {
    const strike = strikesAt(MONITOR_CHAIR);
    this.uniforms.uLevel.value = monitor;
    this.uniforms.uGrowth.value = smoothstep(strike - 0.01, strike + 0.1, t);
  }
}
