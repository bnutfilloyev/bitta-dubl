import * as THREE from 'three';
import type { Vec3 } from '../../../engine/types';
import type { Joints } from './skeleton';

interface Header {
  /** number of points */
  n: number;
  /** shoulder, elbow, wrist and knuckles under their short names */
  joints: Record<'hip' | 'chest' | 'neck' | 'sh' | 'el' | 'wr' | 'kn', Vec3>;
  eye: Vec3;
}

/**
 * Reads the sculpture: the length of a JSON header, the header, then one block of numbers per
 * attribute, four for each point. What they mean is written in grain.glsl.
 */
export function readPoints(file: ArrayBuffer) {
  const headerLength = new DataView(file).getUint32(0, true);
  const headerText = new TextDecoder().decode(new Uint8Array(file, 4, headerLength));
  const { n: count, joints, eye } = JSON.parse(headerText) as Header;
  const { hip, chest, neck, sh: shoulder, el: elbow, wr: wrist, kn: knuckles } = joints;

  const values = count * 4;
  const restPositions = 4 + headerLength;
  const normals = restPositions + values * Int16Array.BYTES_PER_ELEMENT;
  const light = normals + values;
  const skin = light + values;
  const aRestPosition = new THREE.BufferAttribute(
    new Int16Array(file, restPositions, values),
    4,
    true,
  );
  return {
    count,
    /** the left one, in Blender axes */
    eye,
    joints: { hip, chest, neck, shoulder, elbow, wrist, knuckles } satisfies Joints,
    attributes: {
      // three.js counts the points of a geometry by this name
      position: aRestPosition,
      aRestPosition,
      aNormal: new THREE.BufferAttribute(new Int8Array(file, normals, values), 4, true),
      aLight: new THREE.BufferAttribute(new Uint8Array(file, light, values), 4, true),
      aSkin: new THREE.BufferAttribute(new Uint8Array(file, skin, values), 4),
    },
  };
}
