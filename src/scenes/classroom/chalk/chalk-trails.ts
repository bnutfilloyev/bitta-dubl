import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import '../chunks';
import type { Role } from '../flight/cast';
import type { Moment } from '../moment';
import fragmentShader from './chalk-trails.frag.glsl?raw';
import vertexShader from './chalk-trails.vert.glsl?raw';
import { CHALK_BLENDING, ribbonGeometry, type RibbonLine } from './ribbon';

const POINTS_PER_PATH = 191;

/**
 * A dashed chalk line behind every drawing. The paths are complete from the start. Each point
 * knows when its drawing passes, and the shader shows only what lies shortly behind it.
 */
export class ChalkTrails extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(roles: Role[]) {
    super(
      ribbonGeometry(roles.map(trailOf), {
        aAlong: 1,
        aPassedAt: 1,
        aEndsAt: 1,
        aScale: 1,
        aIsYellow: 1,
      }),
      new THREE.ShaderMaterial({
        ...CHALK_BLENDING,
        uniforms: { uFilmTime: { value: 0 }, uBrightness: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 7;
  }

  update({ t, airLevel }: Moment) {
    this.material.uniforms.uFilmTime.value = t;
    this.material.uniforms.uBrightness.value = airLevel * 0.9;
  }
}

function trailOf({ path, drawing }: Role): RibbonLine {
  const moments = Array.from({ length: POINTS_PER_PATH }, (_, i) =>
    lerp(path.start, path.end, i / (POINTS_PER_PATH - 1)),
  );
  const places = moments.map((t) => path.placeAt(t));
  const scales = moments.map((t) => path.scaleAt(t));
  // counted in sizes of the drawing, so that the dashes shrink with it
  let along = 0;
  const distances = places.map((place, i) => {
    along += place.distanceTo(places[Math.max(0, i - 1)]) / Math.max(scales[i], 0.2);
    return along;
  });
  return {
    points: places.map((place) => place.toArray()),
    valuesAt: (i) => [distances[i], moments[i], path.end, scales[i], Number(drawing.isYellow)],
  };
}
