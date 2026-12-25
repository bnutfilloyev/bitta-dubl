import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';
import { cutPart, type ClockPiece } from './cut-part';

/** Everything that moves: the wheels, the hands, the pendulum and the weights. */
export class Clock extends THREE.Group {
  private readonly pieces: { mesh: THREE.Mesh; piece: ClockPiece }[] = [];

  constructor({ nodes, info }: SceneContext) {
    super();
    const parts = info.extra.parts as Record<string, ClockPiece[]>;
    for (const [name, pieces] of Object.entries(parts)) {
      const node = nodes[name];
      cutPart(node, pieces).forEach((mesh, i) => {
        this.add(mesh);
        this.pieces.push({ mesh, piece: pieces[i] });
      });
      node.mesh.removeFromParent();
      node.mesh.geometry.dispose();
    }
  }

  update({ turn, swing, weights }: Moment) {
    for (const { mesh, piece } of this.pieces) {
      if (piece.sinks) mesh.position.y = weights;
      else mesh.rotation.z = piece.swings ? swing : turn * (piece.rate ?? 0);
    }
  }
}
