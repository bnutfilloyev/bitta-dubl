import * as THREE from 'three';
import { clamp, lerp } from '../../../engine/math';

const { sin, cos, exp, min, max, round, PI } = Math;

// The scarf in metres. On one side of the knot the free end streams in the wind. On the other side
// the cloth first goes round the trunk in a loop, then the short end hangs down.
export const FREE_END = 2.7;
export const LOOP = 0.34;
const SHORT_END = 0.46;
export const SHORT_SIDE = LOOP + SHORT_END;
export const WIDTH = 0.5;

/** Metres from sample to sample. */
export const STEP = 0.0155;
/** The sample at the knot. */
const KNOT = round(SHORT_SIDE / STEP);
export const SAMPLES = KNOT + round(FREE_END / STEP) + 1;

/** Radians, a little more than once round the trunk. */
const WOUND = 2 * PI * 1.02;

export interface ScarfPose {
  time: number;
  /** the knot */
  place: THREE.Vector3;
  /** where the wind blows to: radians in the ground plane and upwards */
  heading: number;
  climb: number;
  /** 0..1 */
  gust: number;
  /** 0 = tied to the trunk, 1 = loose */
  loose: number;
}

/** Direction of the cloth at one sample, in radians. Yaw 0 is +x, as for `heading`. */
interface Bend {
  yaw: number;
  pitch: number;
  /** turn around its own length */
  roll: number;
}

/**
 * The middle line of the scarf. It is built from angles, step by step from the knot to both ends,
 * so the cloth never gets longer or shorter. cloth.vert.glsl adds the folds.
 */
export class CenterLine {
  /**
   * Three rows of four numbers per sample, laid out as the texture that the shader reads:
   * place and width; direction and distance from the knot; breadth and flutter.
   */
  readonly data = new Float32Array(SAMPLES * 4 * 3);
  private readonly point = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly breadth = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();

  /** `radius` of the loop around the trunk. */
  constructor(private readonly radius: number) {}

  lay(pose: ScarfPose) {
    const { point, direction } = this;
    const { loose } = pose;

    point.copy(pose.place);
    for (let i = KNOT; i < SAMPLES; i++) {
      const fromKnot = (i - KNOT) * STEP;
      const bend = freeEndAt(fromKnot, pose);
      this.pointAlong(bend);
      const flutter = lerp(clamp((fromKnot - 0.06) / 0.55), 0.85, loose);
      this.write(i, fromKnot, bend.roll, freeEndWidth(fromKnot, loose), flutter);
      point.addScaledVector(direction, STEP);
    }

    point.copy(pose.place);
    const atKnot = freeEndAt(0, pose);
    for (let i = KNOT - 1; i >= 0; i--) {
      const fromKnot = (KNOT - i) * STEP;
      const bend = loopAt(fromKnot, pose, atKnot, this.radius);
      this.pointAlong(bend);
      point.addScaledVector(direction, -STEP);
      const flutter = lerp(clamp((fromKnot - LOOP) / SHORT_END), 0.85, loose);
      this.write(i, -fromKnot, bend.roll, loopWidth(fromKnot, loose), flutter);
    }
  }

  private pointAlong({ yaw, pitch }: Bend) {
    this.direction.set(cos(pitch) * cos(yaw), sin(pitch), cos(pitch) * sin(yaw));
  }

  private write(i: number, fromKnot: number, roll: number, width: number, flutter: number) {
    const { data, point, direction, breadth, normal } = this;
    // without roll the cloth stands upright
    breadth.set(0, 1, 0).addScaledVector(direction, -direction.y).normalize();
    normal.crossVectors(direction, breadth);
    breadth.multiplyScalar(cos(roll)).addScaledVector(normal, sin(roll));
    data.set([point.x, point.y, point.z, width], i * 4);
    data.set([direction.x, direction.y, direction.z, fromKnot], (SAMPLES + i) * 4);
    data.set([breadth.x, breadth.y, breadth.z, flutter], (2 * SAMPLES + i) * 4);
  }
}

/** The free end streams in the wind. Waves run along it and grow towards the tip. */
function freeEndAt(fromKnot: number, { time, heading, climb, gust, loose }: ScarfPose): Bend {
  const share = fromKnot / FREE_END;
  const freedom = lerp(1 - exp(-fromKnot / 0.35), 1, loose * 0.7);
  const swing = freedom * (0.55 + 0.45 * gust + 0.35 * loose);
  const sideways =
    (0.17 + 0.38 * share) * sin(3.7 * fromKnot - 2.7 * time) +
    (0.1 + 0.16 * share) * sin(7.3 * fromKnot - 4.9 * time + 1.3) +
    0.16 * sin(1.3 * fromKnot - 0.7 * time + 0.6);
  const upwards =
    (0.11 + 0.24 * share) * sin(3.1 * fromKnot - 2.1 * time + 2.1) +
    0.1 * sin(6.1 * fromKnot - 3.7 * time + 0.4);
  const sag = (1 - gust) * (0.55 - 0.25 * share) * (1 - exp(-fromKnot / 0.25)) * (1 - loose);
  const roll =
    freedom *
      (0.42 * sin(1.7 * fromKnot - 0.9 * time + 0.4) +
        0.4 * share * sin(2.9 * fromKnot - 1.8 * time + 1.9)) +
    loose * 0.55 * sin(1.1 * fromKnot + 0.5 * time);
  return {
    yaw: heading + swing * sideways,
    pitch: climb * (1 - 0.6 * share) + swing * upwards - sag,
    roll: roll * lerp(clamp(fromKnot / 0.3), 1, loose),
  };
}

/** The loop round the trunk and the short end. They unwind when the scarf comes loose. */
function loopAt(
  fromKnot: number,
  { time, heading, gust, loose }: ScarfPose,
  atKnot: Bend,
  radius: number,
): Bend {
  const hanging = max(0, fromKnot - LOOP);
  const share = clamp(hanging / SHORT_END);
  // the short end leaves the loop backwards, half a turn within a few centimetres
  const wound =
    hanging > 0 ? WOUND + min(hanging / 0.055, 1) * PI * 0.93 : min(fromKnot / radius, WOUND);
  const waves =
    (1 - 0.4 * loose) *
      share *
      (0.45 * sin(5.2 * hanging - 3.6 * time + 1) + 0.22 * sin(9 * hanging - 5.8 * time)) +
    loose * 0.28 * (sin(3 * fromKnot + 2.1 * time) - sin(2.1 * time)) +
    (atKnot.yaw - heading) * exp(-fromKnot * 1.2);
  const tiedPitch =
    hanging > 0
      ? (0.98 - 0.3 * gust) * min(hanging / 0.06, 1) * (1 - 0.25 * share) +
        0.22 * share * sin(4 * hanging - 2.8 * time)
      : 0.055;
  const loosePitch = atKnot.pitch + 0.16 * (sin(2.6 * fromKnot + 1.7 * time) - sin(1.7 * time));
  return {
    yaw: heading + wound * (1 - loose) ** 1.35 + waves,
    pitch: lerp(tiedPitch, loosePitch, loose),
    roll: atKnot.roll + loose * 0.4 * (sin(3 * fromKnot + time) - sin(time)),
  };
}

/** The knot gathers the cloth, away from it the cloth opens. A loose scarf is wide everywhere. */
function freeEndWidth(fromKnot: number, loose: number) {
  const open = 1 - exp(-fromKnot / 0.36);
  return WIDTH * lerp(0.095 + 0.905 * open, 0.62 + 0.33 * open, loose * 0.85);
}

function loopWidth(fromKnot: number, loose: number) {
  const hanging = fromKnot - LOOP;
  const tied = hanging > 0 ? 0.095 + 0.4 * (1 - exp(-hanging / 0.16)) : 0.098;
  return WIDTH * lerp(tied, 0.62 + 0.3 * clamp(fromKnot / 0.5), loose * 0.85);
}
