import * as THREE from 'three';

/** Half of the outline of the floor pan, from the tail to the nose: place and half width. */
const OUTLINE = [
  [-2.24, 0.6],
  [-1.98, 0.76],
  [-1.74, 0.78],
  [1.72, 0.78],
  [1.74, 0.86],
  [2.05, 0.86],
  [2.24, 0.66],
  [2.36, 0.34],
];

/**
 * The model is open from below, which only the reflection in the turntable shows. A floor pan and
 * a wall behind the wheels on each side close it. In the axes of the car, z up.
 */
export function createUnderside(material: THREE.Material) {
  const otherSide = [...OUTLINE].reverse().map(([x, y]) => [x, -y]);
  const corners = [...OUTLINE, ...otherSide].map(([x, y]) => new THREE.Vector2(x, y));
  const pan = new THREE.ShapeGeometry(new THREE.Shape(corners)).translate(0, 0, 0.19);
  const walls = [0.6, -0.6].map((y) =>
    new THREE.PlaneGeometry(4, 0.54).rotateX(Math.PI / 2).translate(0, y, 0.46),
  );
  const underside = new THREE.Group();
  underside.add(...[pan, ...walls].map((geometry) => new THREE.Mesh(geometry, material)));
  return underside;
}
