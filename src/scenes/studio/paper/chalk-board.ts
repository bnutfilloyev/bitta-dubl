import * as THREE from 'three';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Board } from '../layout';
import type { RoomLight } from '../light/room-light';
import vertexShader from '../object-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './chalk-board.frag.glsl?raw';
import { drawBoard } from './draw-board';

/** Just in front of the baked board, otherwise the two surfaces flicker. */
const LIFT = 0.0025;

/** Chalk drawings on the baked blackboard. */
export class ChalkBoard extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  constructor(
    { center, width, height }: Board,
    light: RoomLight,
    shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    const drawing = drawBoard(tier === 'low' ? 1024 : 1536);
    super(
      new THREE.PlaneGeometry(width * 0.985, height * 0.97).translate(
        center.x,
        center.y,
        center.z + LIFT,
      ),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...shared, ...light.uniforms, uDrawing: { value: drawing } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 2;
  }
}
