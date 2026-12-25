import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import { PAINTING_SIZE } from '../drawings/painting';
import type { Role } from '../flight/cast';
import type { Moment } from '../moment';
import wiping from './wiping.glsl?raw';

/** The painted blackboard. Where a drawing has left it, only a wiped smudge stays behind. */
export class Blackboard {
  /** the code and the values for the surface of the board */
  readonly declarations: string;
  readonly uniforms;
  /** for every smear, when its drawing leaves the board */
  private readonly wipedAt: number[];

  constructor(roles: Role[]) {
    const smears = roles.flatMap(({ drawing }) => drawing.smears);
    this.wipedAt = roles.flatMap(({ drawing, path }) => drawing.smears.map(() => path.start));
    this.declarations = `
      const int SMEARS = ${smears.length};
      const vec2 PAINTING_SIZE = vec2(${PAINTING_SIZE.width}, ${PAINTING_SIZE.height});
      ${wiping}`;
    this.uniforms = {
      uSmears: { value: smears.map(([x0, y0, x1, y1]) => new THREE.Vector4(x0, y0, x1, y1)) },
      uSmearRadius: { value: smears.map(([, , , , radius]) => radius) },
      uWiped: { value: smears.map(() => 0) },
    };
  }

  update({ t }: Moment) {
    this.uniforms.uWiped.value = this.wipedAt.map((at) => smoothstep(at - 0.002, at + 0.02, t));
  }
}
