import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import type { SceneContext, SetNode } from '../../../engine/types';
import { GlowingPoints } from '../glowing-points';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './wave-sparks.vert.glsl?raw';

/** The wave lifts sparks off every surface it crosses. */
export class WaveSparks extends GlowingPoints {
  constructor({ nodes, quality }: SceneContext, shared: SharedUniforms) {
    const perSurface = Math.round(4000 * quality.particles);
    const places = [nodes.bake_env, nodes.bake_props].flatMap((part) => scatter(part, perSurface));
    const seeds = Float32Array.from(places, Math.random);
    super(
      new THREE.BufferGeometry()
        .setFromPoints(places)
        .setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1)),
      vertexShader,
      shared,
    );
  }
}

/** Random places on a part that stands still, in set space: only moving parts have a pivot. */
function scatter({ mesh }: SetNode, count: number) {
  const sampler = new MeshSurfaceSampler(mesh).build();
  return Array.from({ length: count }, () => {
    const place = new THREE.Vector3();
    sampler.sample(place);
    return place.applyMatrix4(mesh.matrix);
  });
}
