import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Board } from '../house/board';
import type { Layout } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './shavings.frag.glsl?raw';
import vertexShader from './shavings.vert.glsl?raw';

const { randFloat } = THREE.MathUtils;

const FLOOR = 0.035;
const LYING = 12;

/** Curls of wood. Some lie on the bench from the start, the others fall when a board settles. */
export class Shavings extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(layout: Layout, boards: Board[], shared: SharedUniforms, quality: Quality) {
    const falling = Math.round(34 * Math.max(0.6, quality.particles));
    const shavings = [
      ...Array.from({ length: falling }, (_, i) => {
        const board = boards[Math.floor(((i + 0.5) / falling) * boards.length)];
        return { ...fallingFrom(board, i % 4 === 0, layout), curl: randomCurl() };
      }),
      ...Array.from({ length: LYING }, () => ({ ...lyingOn(layout), curl: randomCurl() })),
    ];
    const ribbon = new THREE.PlaneGeometry(1, 1, 1, 26).translate(0, 0.5, 0);
    super(
      instances(ribbon, {
        aStart: shavings.map(({ start }) => start),
        aDrift: shavings.map(({ drift }) => drift),
        aCurl: shavings.map(({ curl }) => curl),
      }),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: shared,
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
  }
}

/** The rows are explained in shavings.vert.glsl. */
interface Flight {
  start: number[];
  drift: number[];
}

/** From the front of the house, down to the floor or only to the bench. */
function fallingFrom(
  { settlesAt }: Board,
  staysOnBench: boolean,
  { bench, houseToSet }: Layout,
): Flight {
  const top = bench.max.y;
  const reach = staysOnBench ? 0.85 : 0.5;
  const { x, z } = new THREE.Vector3(
    randFloat(-reach, reach),
    0,
    randFloat(0.4, 0.46),
  ).applyMatrix4(houseToSet);
  const start = [
    x,
    top + randFloat(0.1, 0.4),
    staysOnBench ? z : Math.max(z, bench.max.z + 0.03),
    settlesAt,
  ];
  return {
    start,
    drift: staysOnBench
      ? [randFloat(-0.1, 0.1), randFloat(0.04, 0.2), randFloat(-0.02, 0.03), top + 0.001]
      : [randFloat(-0.1, 0.1), randFloat(0.04, 0.2), randFloat(0.04, 0.2), FLOOR],
  };
}

/** Left of the stack, where the plane was at work. */
function lyingOn({ bench, houseToSet }: Layout): Flight {
  const top = bench.max.y;
  const house = new THREE.Vector3().setFromMatrixPosition(houseToSet);
  return {
    start: [randFloat(-1.6, -0.85), top, house.z - randFloat(-0.34, 0.34), -1],
    drift: [0, 0, 0, top],
  };
}

const randomCurl = () => [
  Math.random(),
  randFloat(0, 2 * Math.PI),
  randFloat(0.045, 0.12),
  randFloat(0.005, 0.013),
];
