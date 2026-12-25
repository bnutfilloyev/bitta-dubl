import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Page, Tube } from '../layout';
import type { RiverUniforms } from './ember-path';
import fragmentShader from './embers.frag.glsl?raw';
import vertexShader from './embers.vert.glsl?raw';

/** Embers are born on the glass of the fire tube and on the pages that hang near it. */
interface Birthplaces {
  start: THREE.Vector3;
  glass: Tube;
  pages: Page[];
}

/**
 * Glowing streaks on their way along the river. An ember knows only its seeds and its birthplace,
 * the shader finds the rest from the time and the scroll position.
 */
export class Embers extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(
    birthplaces: Birthplaces,
    river: RiverUniforms,
    { tier, particles }: Quality,
    random: () => number,
  ) {
    const count = Math.round(1700 * Math.max(particles, 0.55));
    const embers = Array.from({ length: count });
    super(
      instances(ribbon(tier === 'low' ? 3 : 6), {
        aSeed: embers.map(() => [random(), random(), random(), random()]),
        aBirth: embers.map(() => placeBirth(birthplaces, random).toArray()),
      }),
      new THREE.ShaderMaterial({
        defines: { RIVER_POINTS: river.uRiver.value.length },
        ...ADDITIVE,
        side: THREE.DoubleSide,
        uniforms: { ...river, uPixel: { value: 0 }, uStretch: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 12;
  }

  /**
   * Fast scrolling pulls the embers into longer streaks. `velocity` is in screens per second,
   * `fov` in degrees.
   */
  update(velocity: number, fov: number) {
    const { uPixel, uStretch } = this.material.uniforms;
    uStretch.value = Math.min(0.02, Math.abs(velocity) * 0.006);
    const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    uPixel.value = viewHeight / innerHeight;
  }
}

/** A strip of quads: x is the side, y runs from the head to the end, z marks the two round caps. */
function ribbon(segments: number) {
  const points: number[] = [];
  const triangles: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const cap = i === 0 ? 1 : i === segments ? -1 : 0;
    points.push(-1, i / segments, cap, 1, i / segments, cap);
    if (i === segments) continue;
    const corner = i * 2;
    triangles.push(corner, corner + 1, corner + 3, corner, corner + 3, corner + 2);
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    .setIndex(triangles);
}

/** A random birthplace, relative to the start of the river. */
function placeBirth({ start, glass, pages }: Birthplaces, random: () => number) {
  if (random() < 0.34) {
    const { top, width, height } = pages[Math.floor(random() * pages.length)];
    const across = (random() - 0.5) * width;
    const down = height * (0.15 + 0.8 * random());
    return new THREE.Vector3(across, -down, 0.03).add(top).sub(start);
  }
  const across = (random() - 0.5) * glass.width * 0.92;
  const out = 0.05 + 0.25 * random();
  const up = (random() - 0.35) * glass.height * 1.5;
  const point = glass.center.clone().addScaledVector(glass.right, across);
  point.addScaledVector(glass.facing, out);
  point.y += up;
  return point.sub(start);
}
