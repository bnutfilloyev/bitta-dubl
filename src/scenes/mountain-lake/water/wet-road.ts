import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import '../chunks';
import { ROAD } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import type { Painting } from './painting';
import fragmentShader from './wet-road.frag.glsl?raw';
import vertexShader from './wet-road.vert.glsl?raw';

const LEFT = -7.7;
const RIGHT = 4.6;
const HALF_WIDTH = 1.4;
/** Height at the edges. The grains of the asphalt are a few millimetres higher and stay dry. */
const LEVEL = 0.4165;
/** How much higher the middle of the road is. */
const CAMBER = 0.022;
const COLUMNS = 110;
const ROWS = 8;

/** Rain water on the baked road. It fills the ruts and mirrors the mountains and guard stones. */
export class WetRoad extends THREE.Mesh {
  constructor(painting: Painting, shared: SharedUniforms) {
    super(
      waterFilm(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { ...shared, uPainting: painting },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
  }
}

/** Follows the bend, the climb and the camber of the road. */
function waterFilm() {
  const film = new THREE.PlaneGeometry(1, 1, COLUMNS, ROWS);
  const { position } = film.attributes;
  const onRoad = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = lerp(LEFT, RIGHT, position.getX(i) + 0.5);
    const across = -2 * HALF_WIDTH * position.getY(i);
    const bend = Math.max(0, x - ROAD.bendsFrom);
    const slope = 2 * ROAD.bend * bend;
    const length = Math.hypot(1, slope);
    const camber = CAMBER * (1 - (across / 1.45) ** 2);
    position.setXYZ(
      i,
      x - (slope / length) * across,
      LEVEL + ROAD.climb * Math.max(0, x) + camber,
      -(ROAD.distance + ROAD.bend * bend ** 2 + across / length),
    );
    onRoad.set([x, across, slope], i * 3);
  }
  film.setAttribute('aOnRoad', new THREE.BufferAttribute(onRoad, 3));
  return film;
}
