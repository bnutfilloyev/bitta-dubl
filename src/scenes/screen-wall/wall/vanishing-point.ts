import * as THREE from 'three';
import type { Car, Wall } from '../layout';

/** Height of the point on the car that covers the end of the street. */
const HEIGHT_ON_CAR = 1.28;
const LOWEST = 1.05;

/**
 * The point on the wall right behind the car, seen from the camera: metres along the curve from its
 * middle, and height. The lines of the street on the screens run out of it.
 */
export function placeVanishingPoint(
  point: THREE.Vector2,
  eye: THREE.Vector3,
  { position }: Car,
  { center, radius }: Wall,
) {
  // where the line of sight over the car meets the cylinder of the wall
  const ray = new THREE.Vector2(position.x - eye.x, position.z - eye.z);
  const from = new THREE.Vector2(eye.x, eye.z).sub(center);
  const a = ray.lengthSq();
  const b = from.dot(ray);
  const c = from.lengthSq() - radius * radius;
  const reach = (-b + Math.sqrt(b * b - a * c)) / a;
  const hit = from.addScaledVector(ray, reach);
  return point.set(
    radius * Math.atan2(hit.x, -hit.y),
    Math.max(LOWEST, eye.y + (HEIGHT_ON_CAR - eye.y) * reach),
  );
}
