import * as THREE from 'three';
import { createBakedUniforms, type BakedUniforms } from './baked-surface';

/** For all shaders of one scene. The engine keeps uTime, uPower and uEye up to date. */
export interface SceneUniforms extends BakedUniforms {
  /** from world space to the space of the set */
  uWorldToSet: THREE.IUniform<THREE.Matrix4>;
  /** the camera in the space of the set */
  uEye: THREE.IUniform<THREE.Vector3>;
}

export const createSceneUniforms = (group: THREE.Group): SceneUniforms => ({
  ...createBakedUniforms(),
  uWorldToSet: { value: group.matrixWorld.clone().invert() },
  uEye: { value: new THREE.Vector3() },
});
