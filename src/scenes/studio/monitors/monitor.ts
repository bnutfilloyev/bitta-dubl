import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Tube } from '../layout';
import type { Moment } from '../moment';
import vertexShader from '../object-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import { drawCaptions } from './draw-captions';
import { drawChalkLine } from './draw-chalk-line';
import chalk from './picture-chalk.glsl?raw';
import fire from './picture-fire.glsl?raw';
import forest from './picture-forest.glsl?raw';
import heartbeat from './picture-heartbeat.glsl?raw';
import tubeShader from './tube.frag.glsl?raw';

/** What a monitor plays, and its halo in the air. */
interface Tape {
  picture: string;
  /** how much the picture darkens behind the caption */
  captionShade: number;
  halo: { size: number; color: string; intensity: number };
}

const TAPES: Tape[] = [
  {
    picture: heartbeat,
    captionShade: 0.45,
    halo: { size: 1.25, color: '#58c79a', intensity: 0.055 },
  },
  {
    picture: chalk,
    captionShade: 0.45,
    halo: { size: 1.35, color: '#9fb0bd', intensity: 0.04 },
  },
  {
    picture: forest,
    captionShade: 0.45,
    halo: { size: 1.25, color: '#8fb0b4', intensity: 0.055 },
  },
  {
    picture: fire,
    captionShade: 0.88,
    halo: { size: 2.3, color: '#ff6a18', intensity: 0.1 },
  },
];

export function createMonitors(tubes: Tube[], shared: SharedUniforms, tier: Quality['tier']) {
  const uniforms = {
    ...shared,
    uCaptions: { value: drawCaptions() },
    uChalkLine: { value: drawChalkLine() },
  };
  return tubes.map((tube, i) => new Monitor(tube, i, uniforms, tier));
}

/** The live glass in front of a baked monitor case. */
class Monitor extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  private readonly halo: Glow;

  constructor(
    tube: Tube,
    private readonly index: number,
    uniforms: Record<string, THREE.IUniform>,
    tier: Quality['tier'],
  ) {
    const { picture, captionShade, halo } = TAPES[index];
    super(
      glassGeometry(tube),
      new THREE.ShaderMaterial({
        defines: {
          NOISE_OCTAVES: tier === 'low' ? 3 : 4,
          CAPTION_SHADE: captionShade,
          ...(tier !== 'low' && { COLOR_BLEED: 1 }),
        },
        side: THREE.DoubleSide,
        uniforms: {
          ...uniforms,
          uStrike: { value: 0 },
          uStory: { value: 0 },
          uLevel: { value: 0 },
          uIndex: { value: index },
          uSize: { value: new THREE.Vector2(tube.width, tube.height) },
        },
        vertexShader,
        fragmentShader: tubeShader.replace('// @picture', picture),
      }),
    );
    const inFront = tube.center.clone().addScaledVector(tube.facing, 0.1);
    this.halo = new Glow(inFront, halo.size, halo.color, halo.intensity);
    this.add(this.halo);
  }

  update({ tubes, presence }: Moment) {
    const { strike, story, picture, halo } = tubes[this.index];
    const { uStrike, uStory, uLevel } = this.material.uniforms;
    uStrike.value = strike;
    uStory.value = story;
    uLevel.value = picture * presence;
    this.halo.update(halo * presence);
  }
}

/** The bulging front of a tube in set space, a little larger than the opening of the case. */
function glassGeometry({ center, right, facing, width, height, bulge }: Tube) {
  const OVERLAP = 1.02;
  const halfWidth = (width / 2) * OVERLAP;
  const halfHeight = (height / 2) * OVERLAP;
  const geometry = new THREE.PlaneGeometry(2, 2, 28, 20);
  const { position, normal, uv } = geometry.attributes;
  const point = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    point
      .copy(center)
      .addScaledVector(right, x * halfWidth)
      .addScaledVector(up, y * halfHeight)
      .addScaledVector(facing, bulge * (1 - (x * x + y * y) / 2));
    position.setXYZ(i, point.x, point.y, point.z);
    // rounder than the shape, so that the reflections bend like on real glass
    point
      .copy(facing)
      .addScaledVector(right, ((bulge * x) / halfWidth) * 1.6)
      .addScaledVector(up, ((bulge * y) / halfHeight) * 1.6)
      .normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
    uv.setXY(i, (x * OVERLAP + 1) / 2, (y * OVERLAP + 1) / 2);
  }
  geometry.computeBoundingSphere();
  return geometry;
}
