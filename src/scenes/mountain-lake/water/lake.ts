import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import vertexShader from '../../../shaders/position.vert.glsl?raw';
import '../chunks';
import { BACKDROP, WATER_LEVEL } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './lake.frag.glsl?raw';
import type { Painting } from './painting';

const LEFT = -8;
const RIGHT = 5.4;
/** z where the water starts in front, under the shore */
const FRONT = -6.9;

/** Live water. It mirrors the painted mountains, the shore and the lamps and laps at the stones. */
export class Lake extends THREE.Mesh {
  constructor(context: SceneContext, painting: Painting, shared: SharedUniforms) {
    const shore: THREE.IUniform<THREE.Texture | null> = { value: null };
    super(
      waterSheet(),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, uPainting: painting, uShore: shore },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
    void context.loadTexture('shore.png').then((texture) => {
      texture.minFilter = THREE.LinearFilter;
      shore.value = texture;
    });
  }
}

/** Reaches from the shore to the curved foot of the backdrop. */
function waterSheet() {
  const sheet = new THREE.PlaneGeometry(1, 1, 48, 20);
  const { position } = sheet.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = lerp(LEFT, RIGHT, position.getX(i) + 0.5);
    const back = BACKDROP.curve * (x / (BACKDROP.width / 2)) ** 2 - BACKDROP.distance - 0.03;
    position.setXYZ(i, x, WATER_LEVEL, lerp(FRONT, back, position.getY(i) + 0.5));
  }
  return sheet;
}
