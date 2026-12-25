import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './star-trail.frag.glsl?raw';
import vertexShader from './star-trail.vert.glsl?raw';

const SEGMENTS = 90;

/** The ribbon of light behind the star. It lies along the whole path and is lit up to the star. */
export class StarTrail extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(path: THREE.CatmullRomCurve3, { uTime }: SharedUniforms) {
    super(
      ribbon(path),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        uniforms: { uTime, uStarPlace: { value: 0 }, uLevel: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 6;
  }

  update(place: number, level: number) {
    this.material.uniforms.uStarPlace.value = place;
    this.material.uniforms.uLevel.value = level;
    this.visible = level > 0.004;
  }
}

/** Pairs of points along the path. The shader moves them apart, square to the line of sight. */
function ribbon(path: THREE.CatmullRomCurve3) {
  const points: THREE.Vector3[] = [];
  const directions: number[] = [];
  const places: number[] = [];
  const triangles: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const place = i / SEGMENTS;
    const point = path.getPoint(place);
    const direction = path.getTangent(place).toArray();
    points.push(point, point);
    directions.push(...direction, ...direction);
    places.push(place, -1, place, 1);
    if (i === SEGMENTS) continue;
    const corner = i * 2;
    triangles.push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
  }
  return new THREE.BufferGeometry()
    .setFromPoints(points)
    .setAttribute('aDirection', new THREE.Float32BufferAttribute(directions, 3))
    .setAttribute('aPlace', new THREE.Float32BufferAttribute(places, 2))
    .setIndex(triangles);
}
