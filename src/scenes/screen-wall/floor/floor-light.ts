import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { SceneContext } from '../../../engine/types';
import { bakedLightOf } from '../baked-light';
import '../chunks';
import vertexShader from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './floor-light.frag.glsl?raw';

/**
 * The floor and the top of the turntable only add their own light to the picture. What they mirror
 * is drawn first, see `FloorReflections` and `Taxi`.
 */
export function lightFloor(context: SceneContext, shared: SharedUniforms) {
  for (const part of ['bake_floor', 'dyn_table']) {
    const mesh: THREE.Mesh = context.nodes[part].mesh;
    mesh.material = new THREE.ShaderMaterial({
      ...ADDITIVE,
      uniforms: { ...shared, ...bakedLightOf(context, part) },
      vertexShader,
      fragmentShader,
    });
    mesh.renderOrder = -2;
  }
  // it lies at the same height as other baked parts, which would flicker through
  context.nodes.bake_floor.position.y += 0.004;
}
