import * as THREE from 'three';
import { ADDITIVE } from '../effects/blending';
import { smoothstep } from '../engine/math';
import { RING_RADIUS, SEATS } from '../engine/ring';
import '../shaders/chunks';
import positionVertex from '../shaders/position.vert.glsl?raw';
import { CUES } from './cues';
import holesFragment from './film-holes.frag.glsl?raw';
import holesVertex from './film-holes.vert.glsl?raw';
import reelFragment from './reel.frag.glsl?raw';

const DISC_RADIUS = RING_RADIUS - 3.4;
const HOLES_PER_SEAT = 8;
const OUTER_HOLES = { radius: RING_RADIUS + 18.4, width: 1.7, depth: 1.25 };
const INNER_HOLES = { radius: RING_RADIUS - 1.9, width: 1.15, depth: 0.95 };

/** What only shows from high above: the stage is a film reel, the ring of sets is the film. */
export class Reel extends THREE.Group {
  private readonly disc = createDisc();
  private readonly holes = createHoles();

  constructor() {
    super();
    this.visible = false;
    this.add(this.disc, this.holes);
  }

  update(t: number, time: number) {
    const level = smoothstep(...CUES.reelShows, t);
    this.visible = level > 0.002;
    this.disc.material.uniforms.uLevel.value = level * 0.2;
    this.disc.material.uniforms.uTurn.value = time * 0.05 + t * 5;
    this.holes.material.uniforms.uLevel.value = level * 0.85;
  }
}

function createDisc() {
  const material = new THREE.ShaderMaterial({
    ...ADDITIVE,
    defines: { DISC_RADIUS: DISC_RADIUS.toFixed(2) },
    uniforms: {
      uLevel: { value: 0 },
      uTurn: { value: 0 },
      uColor: { value: new THREE.Color('#ffcf94') },
    },
    vertexShader: positionVertex,
    fragmentShader: reelFragment,
  });
  const geometry = new THREE.CircleGeometry(DISC_RADIUS, 96).rotateX(-Math.PI / 2);
  const disc = new THREE.Mesh(geometry, material);
  disc.position.y = 0.03;
  disc.renderOrder = 4;
  disc.frustumCulled = false;
  return disc;
}

function createHoles() {
  const perRow = SEATS * HOLES_PER_SEAT;
  const holes = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      ...ADDITIVE,
      uniforms: { uLevel: { value: 0 } },
      vertexShader: holesVertex,
      fragmentShader: holesFragment,
    }),
    perRow * 2,
  );
  const hole = new THREE.Object3D();
  [INNER_HOLES, OUTER_HOLES].forEach(({ radius, width, depth }, row) => {
    for (let i = 0; i < perRow; i++) {
      const angle = ((i + 0.5) / perRow) * Math.PI * 2;
      hole.position.set(radius * Math.sin(angle), 0.05, -radius * Math.cos(angle));
      hole.rotation.y = -angle;
      hole.scale.set(width, 1, depth);
      hole.updateMatrix();
      holes.setMatrixAt(row * perRow + i, hole.matrix);
    }
  });
  holes.renderOrder = 4;
  holes.frustumCulled = false;
  return holes;
}
