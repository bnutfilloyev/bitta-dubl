import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import { treeSpace } from './tree-space';
import fragmentShader from './twigs.frag.glsl?raw';
import vertexShader from './twigs.vert.glsl?raw';

/** The thin wood of the poplar. It moves too much for baked light. */
export function dressTwigs({ unlitNodes, anchors }: SceneContext, shared: SharedUniforms) {
  for (const twigs of unlitNodes.dyn_twigs.children) {
    if (!(twigs instanceof THREE.Mesh)) continue;
    twigs.material = new THREE.ShaderMaterial({
      uniforms: { ...shared, ...treeSpace(twigs), uTree: { value: anchors.tree } },
      vertexShader,
      fragmentShader,
    });
  }
}
