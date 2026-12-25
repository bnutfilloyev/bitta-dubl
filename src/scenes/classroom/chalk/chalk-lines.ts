import * as THREE from 'three';
import type { Vec3 } from '../../../engine/types';
import '../chunks';
import { PARTS, type ChalkLine } from '../drawings/line-art';
import fragmentShader from './chalk-lines.frag.glsl?raw';
import vertexShader from './chalk-lines.vert.glsl?raw';
import { CHALK_BLENDING, ribbonGeometry } from './ribbon';

interface ChalkState {
  /** 0..1, how much of it the chalk has gone over */
  drawn: number;
  /** 0 = flat on the board, 1 = solid and in the air */
  airborne: number;
  /** 0..1, how far it has crumbled away */
  crumbled: number;
  brightness: number;
  /** of a line, in metres */
  halfWidth: number;
  /** in radians */
  wingAngle: number;
  wheelAngle: number;
  /** 0..1, the wings are folded */
  folded: number;
}

/** A drawing of glowing chalk whose wings, wheels and flames move. */
export class ChalkLines extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(lines: ChalkLine[], uTime: THREE.IUniform<number>) {
    super(
      chalkGeometry(lines),
      new THREE.ShaderMaterial({
        ...CHALK_BLENDING,
        defines: PARTS,
        uniforms: {
          uTime,
          uDrawn: { value: 0 },
          uAirborne: { value: 0 },
          uCrumbled: { value: 0 },
          uBrightness: { value: 0 },
          uHalfWidth: { value: 0 },
          uWingAngle: { value: 0 },
          uWheelAngle: { value: 0 },
          uFolded: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 8;
  }

  show(state: ChalkState) {
    const { uniforms } = this.material;
    uniforms.uDrawn.value = state.drawn;
    uniforms.uAirborne.value = state.airborne;
    uniforms.uCrumbled.value = state.crumbled;
    uniforms.uBrightness.value = state.brightness;
    uniforms.uHalfWidth.value = state.halfWidth;
    uniforms.uWingAngle.value = state.wingAngle;
    uniforms.uWheelAngle.value = state.wheelAngle;
    uniforms.uFolded.value = state.folded;
  }
}

function chalkGeometry(lines: ChalkLine[]) {
  const distances = lines.map(({ points }) => distancesAlong(points));
  const lengths = distances.map((line) => line[line.length - 1]);
  const painted = lengths.filter((_, i) => !lines[i].isAdded).reduce((sum, length) => sum + length);

  let before = 0;
  const ribbons = lines.map((line, index) => {
    const start = before;
    if (!line.isAdded) before += lengths[index];
    const perLine = [
      Number(line.isYellow),
      line.part,
      ...line.joint,
      Number(line.isAdded),
      line.weight,
    ];
    return {
      points: line.points,
      valuesAt(point: number) {
        const distance = distances[index][point];
        return [
          // no two lines may show the same grain
          distance + index * 1.37,
          Math.min(distance, lengths[index] - distance),
          (start + distance) / painted,
          ...perLine,
        ];
      },
    };
  });
  return ribbonGeometry(ribbons, {
    aAlong: 1,
    aFromEnd: 1,
    aDrawnAt: 1,
    aIsYellow: 1,
    aPart: 1,
    aJoint: 2,
    aIsAdded: 1,
    aWeight: 1,
  });
}

/** For every point of a line, how far it is from the start. */
function distancesAlong(points: Vec3[]) {
  let distance = 0;
  return points.map(([x, y, z], i) => {
    const [previousX, previousY, previousZ] = points[Math.max(0, i - 1)];
    distance += Math.hypot(x - previousX, y - previousY, z - previousZ);
    return distance;
  });
}
