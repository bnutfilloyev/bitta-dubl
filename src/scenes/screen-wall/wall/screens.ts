import * as THREE from 'three';
import '../chunks';
import type { Screen } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './screens.frag.glsl?raw';
import vertexShader from './screens.vert.glsl?raw';

/** In front of the baked glass, otherwise the two surfaces flicker. */
const LIFT = 0.002;

/** The live glass of all screens. */
export class Screens extends THREE.InstancedMesh {
  constructor(screens: Screen[], shared: SharedUniforms) {
    super(
      screenGeometry(new THREE.PlaneGeometry(1, 1, 10, 8), screens),
      new THREE.ShaderMaterial({
        uniforms: shared,
        vertexShader,
        fragmentShader,
      }),
      screens.length,
    );
    screens.forEach((screen, i) => this.setMatrixAt(i, matrixOf(screen)));
  }
}

/** Gives every copy of the shape the number of its screen, counted from `first`. */
export function screenGeometry(shape: THREE.PlaneGeometry, screens: Screen[], first = 0) {
  const perScreen = (value: (screen: Screen, i: number) => number) =>
    new THREE.InstancedBufferAttribute(Float32Array.from(screens, value), 1);
  shape.setAttribute(
    'aScreen',
    perScreen((_, i) => first + i),
  );
  shape.setAttribute(
    'aTube',
    perScreen(({ isTube }) => Number(isTube)),
  );
  return shape;
}

/** Puts a square of one metre in the place of the screen. */
export function matrixOf({ center, right, up, width, height }: Screen) {
  const forward = right.clone().cross(up).normalize();
  return new THREE.Matrix4()
    .makeBasis(right.clone().multiplyScalar(width), up.clone().multiplyScalar(height), forward)
    .setPosition(center.x + forward.x * LIFT, center.y, center.z + forward.z * LIFT);
}
