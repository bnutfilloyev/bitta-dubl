import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** What a piece of a lamp is made of, for the shader. */
export const MATERIALS = { ENAMEL: 0, REFLECTOR: 1, BULB: 2, METAL: 3 } as const;

type Outline = [radius: number, height: number][];

const SHADE: Outline = [
  [0.026, 0.133],
  [0.03, 0.123],
  [0.034, 0.093],
  [0.052, 0.086],
  [0.075, 0.074],
  [0.104, 0.057],
  [0.13, 0.038],
  [0.152, 0.017],
  [0.166, -0.002],
  [0.172, -0.01],
  [0.172, -0.016],
  [0.167, -0.016],
];

const INSIDE_OF_SHADE: Outline = [
  [0.167, -0.016],
  [0.163, -0.004],
  [0.15, 0.012],
  [0.128, 0.033],
  [0.103, 0.051],
  [0.074, 0.068],
  [0.04, 0.079],
  [0, 0.081],
];

/** Shade, reflector, bulb, socket, cap and flex. The anchor of a lamp is the middle of its bulb. */
export function lampHeadShape(segments: number) {
  return mergeGeometries([
    madeOf('ENAMEL', turned(SHADE, segments)),
    madeOf('REFLECTOR', turned(INSIDE_OF_SHADE, segments)),
    madeOf(
      'BULB',
      new THREE.SphereGeometry(0.036, 22, 16).scale(1, 1.22, 1).translate(0, -0.004, 0),
    ),
    madeOf('METAL', new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14).translate(0, 0.052, 0)),
    madeOf('METAL', new THREE.CylinderGeometry(0.012, 0.028, 0.05, 14).translate(0, 0.153, 0)),
    madeOf(
      'METAL',
      new THREE.CylinderGeometry(0.0055, 0.0055, 1.56, 6, 1, true).translate(0, 0.94, 0),
    ),
  ]);
}

/** A small round bulb of the make-up mirror. */
export const mirrorBulbShape = () => madeOf('BULB', new THREE.SphereGeometry(0.0305, 20, 14));

const turned = (outline: Outline, segments: number) =>
  new THREE.LatheGeometry(
    outline.map(([radius, height]) => new THREE.Vector2(radius, height)),
    segments,
  );

function madeOf(material: keyof typeof MATERIALS, shape: THREE.BufferGeometry) {
  const values = new Float32Array(shape.attributes.position.count).fill(MATERIALS[material]);
  return shape.setAttribute('aMaterial', new THREE.BufferAttribute(values, 1));
}
