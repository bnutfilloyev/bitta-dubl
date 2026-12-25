import * as THREE from 'three';

/** In set space: along the painted sky, then down and forward into the chair. */
export const createStarPath = (impact: THREE.Vector3) =>
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.4, 4.5, -11.4),
    new THREE.Vector3(-5.2, 5.35, -11.4),
    new THREE.Vector3(-0.6, 5.55, -11.2),
    new THREE.Vector3(2.3, 4.75, -10),
    new THREE.Vector3(2.2, 3.1, -7.9),
    impact,
  ]);
