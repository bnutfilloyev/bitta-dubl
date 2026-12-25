import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(1, 0, 0);

const right = new THREE.Vector3();
const above = new THREE.Vector3();
const matrix = new THREE.Matrix4();
const roll = new THREE.Quaternion();

/** A turn that points x along a direction, keeps y up and then rolls around x, in radians. */
export function banked(direction: THREE.Vector3, bank: number, target = new THREE.Quaternion()) {
  right.crossVectors(direction, UP);
  right.divideScalar(Math.max(right.length(), 1e-4));
  above.crossVectors(right, direction);
  target.setFromRotationMatrix(matrix.makeBasis(direction, above, right));
  return target.multiply(roll.setFromAxisAngle(FORWARD, bank));
}
