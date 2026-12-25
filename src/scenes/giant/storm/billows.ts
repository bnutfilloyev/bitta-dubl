import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import '../chunks';
import fragmentShader from './billow.frag.glsl?raw';

interface BillowsOptions {
  /** knows where they are and how they move */
  vertexShader: string;
  count: number;
  /** 1 = the warm, even light of the giant's own sand, 0 = dust with light and shade */
  warmth: 0 | 1;
  /** picks other random numbers for each kind */
  series: number;
}

/** A handful of large, soft sprites of dust. */
export class Billows extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(
    { vertexShader, count, warmth, series }: BillowsOptions,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    super(
      instances(new THREE.PlaneGeometry(1, 1), { aSeed: seeds(count, series) }),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...uniforms, uWarmth: { value: warmth }, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 4;
    this.frustumCulled = false;
  }

  show(level: number) {
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
  }
}

/** Four numbers, 0..1, for each billow. The first one spreads them evenly. */
const seeds = (count: number, series: number) =>
  Array.from({ length: count }, (_, i) => {
    const random = (frequency: number) => {
      const value = Math.sin((i + 1) * frequency + series * 7.7) * 43758.5453;
      return value - Math.floor(value);
    };
    return [(i + 0.5 * random(3.1)) / count, random(12.9898), random(78.233), random(37.719)];
  });
