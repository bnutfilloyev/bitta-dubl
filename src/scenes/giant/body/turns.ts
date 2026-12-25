import * as THREE from 'three';

/** A bone that turns by `turn` and keeps its joint, `rest` in the rest pose, at `now`. */
export function pinned(turn: THREE.Matrix4, rest: THREE.Vector3, now: THREE.Vector3) {
  const turned = rest.clone().applyMatrix4(turn);
  return turn.clone().setPosition(now.clone().sub(turned));
}

/** The turn that points the x axis along `direction` and the y axis as far to `side` as it can. */
export function facing(direction: THREE.Vector3, side: THREE.Vector3) {
  const along = direction.clone().normalize();
  const across = perpendicular(side, along);
  return new THREE.Matrix4().makeBasis(
    along,
    across,
    new THREE.Vector3().crossVectors(along, across),
  );
}

/** The part of `direction` at a right angle to `axis`. The axis and the result have length 1. */
export const perpendicular = (direction: THREE.Vector3, axis: THREE.Vector3) =>
  direction.clone().addScaledVector(axis, -direction.dot(axis)).normalize();
