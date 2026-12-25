import * as THREE from 'three';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './taxi.vert.glsl?raw';

/** For the parts of the taxi that shine. Nothing was baked on them. */
export class TaxiMaterial extends THREE.ShaderMaterial {
  constructor(
    fragmentShader: string,
    uniforms: SharedUniforms & Record<string, THREE.IUniform>,
    settings: THREE.ShaderMaterialParameters = {},
  ) {
    super({
      side: THREE.DoubleSide,
      uniforms: { ...uniforms, uLit: { value: 0 } },
      vertexShader,
      fragmentShader,
      ...settings,
    });
  }
}

/** A part of the taxi can be made of several meshes. */
export function dress(part: THREE.Group, material: THREE.Material) {
  for (const mesh of part.children) {
    if (mesh instanceof THREE.Mesh) mesh.material = material;
  }
}
