import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import type { Board } from './board';

/** Where every board is, as a small texture. The layout is explained in board-pose.vert.glsl. */
export class BoardPoses {
  readonly texture: THREE.DataTexture;
  private readonly values: Float32Array;
  private readonly place = { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  private writtenAt?: number;

  constructor(private readonly boards: Board[]) {
    const { length } = boards;
    this.values = new Float32Array(length * 2 * 4);
    this.texture = new THREE.DataTexture(this.values, length, 2, THREE.RGBAFormat, THREE.FloatType);
  }

  /** `t` is the place in the scene, the angle is in radians. */
  update(t: number, doorAngle: number) {
    if (t === this.writtenAt) return;
    this.writtenAt = t;
    const { boards, values, place } = this;
    boards.forEach((board, column) => {
      const progress = board.progressAt(t);
      board.placeAt(progress, doorAngle, place);
      place.position.toArray(values, column * 4);
      values[column * 4 + 3] = smoothstep(0.7, 0.95, progress);
      place.rotation.toArray(values, (boards.length + column) * 4);
    });
    this.texture.needsUpdate = true;
  }
}
