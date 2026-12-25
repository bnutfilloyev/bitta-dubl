import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import '../chunks';
import fragmentShader from './flames.frag.glsl?raw';
import vertexShader from './flames.vert.glsl?raw';

/** Candle flames with their halos. */
export class Flames extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(wicks: THREE.Vector3[]) {
    super(
      instances(new THREE.PlaneGeometry(1.5, 1.5), { aWick: wicks.map((wick) => wick.toArray()) }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        defines: { CANDLES: wicks.length },
        uniforms: { uBrightness: { value: wicks.map(() => 0) }, uTime: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 7;
  }

  /** `brightness` has one number per candle, 0 = out. */
  update(brightness: number[], time: number) {
    this.material.uniforms.uBrightness.value = brightness;
    this.material.uniforms.uTime.value = time;
  }
}
