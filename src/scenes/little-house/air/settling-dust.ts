import * as THREE from 'three';
import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Board } from '../house/board';
import type { BoardPlan } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './settling-dust.vert.glsl?raw';

const { randFloat } = THREE.MathUtils;

/** A breath of dust where a board comes to its seat. */
export class SettlingDust extends LightPoints {
  constructor(boards: Board[], shared: SharedUniforms, quality: Quality) {
    const perBoard = Math.round(16 * Math.max(0.5, quality.particles));
    const rows = boards.flatMap((board) =>
      Array.from({ length: perBoard }, (_, i) => grain(board, i < perBoard / 2)),
    );
    const layout = { position: 3, aDirection: 3, aStartsAt: 1, aSeed: 1, aIsCloud: 1 };
    super(interleavedPoints(new Float32Array(rows.flat()), layout), vertexShader, shared);
  }
}

/** It comes out from under the board, a moment before the board sits. */
function grain({ plan, settlesAt }: Board, isCloud: boolean) {
  const { x, y, z } = pointAlong(plan);
  const direction = [randFloat(-1, 1), randFloat(0, 0.6), randFloat(-1, 1)];
  return [x, y - 0.008, z, ...direction, settlesAt - 0.002, Math.random(), Number(isCloud)];
}

/** Somewhere on the longest axis of a board in its seat. */
function pointAlong({ size, built }: BoardPlan) {
  const metres = size.toArray();
  const longest = metres.indexOf(Math.max(...metres));
  return new THREE.Vector3()
    .setComponent(longest, randFloat(-0.5, 0.5) * metres[longest])
    .applyQuaternion(built.rotation)
    .add(built.position);
}
