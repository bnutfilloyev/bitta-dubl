import * as THREE from 'three';
import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import { lerp } from '../../../engine/math';
import { fromBlender } from '../../../engine/ring';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { onBoard } from '../drawings/painting';
import type { Role } from '../flight/cast';
import type { Sunlight } from '../light/sunlight';
import type { Moment } from '../moment';
import vertexShader from './chalk-dust.vert.glsl?raw';

const GRAINS_PER_DRAWING = 780;
/** The share that bursts out when a drawing leaves the board. The rest falls on its way. */
const BURST = 0.34;

const LAYOUT = {
  position: 3,
  aLoosenedAt: 1,
  aVelocity: 3,
  aScale: 1,
  aIsYellow: 1,
  aSeed: 1,
};

/** Chalk dust that falls off the drawings. `t` drives it, so it returns when the film runs back. */
export class ChalkDust extends LightPoints {
  constructor({ quality, uniforms }: SceneContext, sunlight: Sunlight, roles: Role[]) {
    const count = Math.round(GRAINS_PER_DRAWING * quality.particles);
    // the rocket flies longest and leaves twice as much
    const grains = [...roles, roles[0]].flatMap((role) =>
      Array.from({ length: count }, (_, i) =>
        i < count * BURST ? grainFromBoard(role) : grainOnTheWay(role),
      ),
    );
    super(interleavedPoints(new Float32Array(grains.flat()), LAYOUT), vertexShader, {
      ...sunlight.uniforms,
      uTime: uniforms.uTime,
      uFilmTime: { value: 0 },
      uIntensity: { value: 0 },
    });
    this.renderOrder = 8;
  }

  update({ t, airLevel, darkness }: Moment) {
    this.material.uniforms.uFilmTime.value = t;
    this.material.uniforms.uIntensity.value = airLevel * lerp(0.7, 1.15, darkness);
  }
}

const eitherWay = () => Math.random() * 2 - 1;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function grainFromBoard({ drawing, path }: Role) {
  const { points, isYellow } = pick(drawing.lines.filter((line) => !line.isAdded));
  // on the board all lines are flat
  const [x, y] = pick(points);
  const place = new THREE.Vector3(x, y, 0)
    .applyAxisAngle(new THREE.Vector3(0, 0, 1), drawing.tilt)
    .add(fromBlender(onBoard(drawing.center)));
  return [
    place.x,
    place.y,
    place.z + 0.02,
    path.start + Math.random() * 0.012,
    eitherWay() * 0.35,
    eitherWay() * 0.35 - 0.15,
    Math.random() * 0.9,
    1,
    Number(isYellow),
    Math.random(),
  ];
}

function grainOnTheWay({ drawing, path }: Role) {
  const t = lerp(path.start + 0.004, path.end, Math.random());
  const place = path.placeAt(t);
  const scale = path.scaleAt(t);
  const spread = () => eitherWay() * 0.1 * scale;
  return [
    place.x + spread(),
    place.y + spread(),
    place.z + spread(),
    t,
    eitherWay(),
    eitherWay(),
    eitherWay(),
    scale,
    Number(drawing.isYellow),
    Math.random(),
  ];
}
