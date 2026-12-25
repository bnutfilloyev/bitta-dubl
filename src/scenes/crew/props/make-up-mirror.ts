import * as THREE from 'three';
import '../chunks';
import { MIRROR_CHAIR } from '../cues';
import type { Layout } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './make-up-mirror.frag.glsl?raw';
import vertexShader from './make-up-mirror.vert.glsl?raw';

const SIZE = { width: 0.64, height: 0.62 };
const MIDDLE_HEIGHT = 1.18;
/** The glass lies this far behind the bulbs. */
const BEHIND_BULBS = 0.0455;

/**
 * The glass between the bulbs. It shows its own bulbs and the nine lamps, so the reflections slide
 * across it while the camera passes.
 */
export function createMirror({ chairs, mirrorBulbs }: Layout, shared: SharedUniforms) {
  const [left, right] = mirrorBulbs;
  const toRight = right.clone().sub(left).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const facing = new THREE.Vector3().crossVectors(toRight, up);
  const toSet = new THREE.Matrix4()
    .makeBasis(toRight, up, facing)
    .setPosition(
      left.clone().lerp(right, 0.5).setY(MIDDLE_HEIGHT).addScaledVector(facing, -BEHIND_BULBS),
    );
  const toMirror = toSet.clone().invert();
  const inMirror = (point: THREE.Vector3) => point.clone().applyMatrix4(toMirror);

  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE.width, SIZE.height),
    new THREE.ShaderMaterial({
      defines: { MIRROR_BULBS: mirrorBulbs.length, MIRROR_CHAIR },
      uniforms: {
        ...shared,
        uHalfSize: { value: new THREE.Vector2(SIZE.width / 2, SIZE.height / 2) },
        uMirrorBulbs: { value: mirrorBulbs.map(inMirror) },
        uLamps: { value: chairs.map(({ lamp }) => inMirror(lamp)) },
      },
      vertexShader,
      fragmentShader,
    }),
  );
  mirror.applyMatrix4(toSet);
  return mirror;
}
