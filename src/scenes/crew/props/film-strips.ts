import * as THREE from 'three';
import '../chunks';
import { FILM_BIN_CHAIR } from '../cues';
import type { Layout } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './film-strips.frag.glsl?raw';
import vertexShader from './film-strips.vert.glsl?raw';

const STRIPS = 9;

/**
 * Strips of 35 mm film on the pins of the trim bin, which stands in line with the chair beside it.
 * The first one hangs free and turns.
 */
export function createFilmStrips(
  { chairs, filmBar: [left, right] }: Layout,
  shared: SharedUniforms,
) {
  const { back } = chairs[FILM_BIN_CHAIR];
  const strips = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1, 2, 44).translate(0, -0.5, 0),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      defines: { FILM_BIN_CHAIR },
      uniforms: { ...shared },
      vertexShader,
      fragmentShader,
    }),
    STRIPS,
  );
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), back.facing);
  const pin = new THREE.Vector3();
  const matrix = new THREE.Matrix4().makeRotationFromQuaternion(turn);
  for (let i = 0; i < STRIPS; i++) {
    pin.lerpVectors(left, right, 0.005 + 0.98 * (i / (STRIPS - 1)));
    if (i === 0) pin.addScaledVector(back.right, -0.085);
    strips.setMatrixAt(i, matrix.setPosition(pin));
  }
  strips.frustumCulled = false;
  return strips;
}
