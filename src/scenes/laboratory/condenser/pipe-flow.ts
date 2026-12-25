import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './pipe-flow.frag.glsl?raw';
import vertexShader from './pipe-flow.vert.glsl?raw';

const RADIUS = 0.0043;

/** The potion in the pipe: slugs with gaps between them. */
export class PipeFlow extends THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial> {
  constructor(pipe: THREE.Curve<THREE.Vector3>, shared: SharedUniforms, segments: number) {
    super(
      new THREE.TubeGeometry(pipe, segments, RADIUS, 6),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...shared, uFilled: { value: 0 }, uFlow: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 3;
    this.frustumCulled = false;
  }

  /** `filled` is the share of the pipe that the potion has reached, `flow` counts slugs. */
  update(filled: number, flow: number) {
    this.material.uniforms.uFilled.value = filled;
    this.material.uniforms.uFlow.value = flow;
  }
}
