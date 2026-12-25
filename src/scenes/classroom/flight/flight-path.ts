import * as THREE from 'three';
import { clamp, lerp } from '../../../engine/math';
import { fromBlender } from '../../../engine/ring';
import { hermite } from '../curves';

/** Where a drawing is at a moment of the scene, in Blender metres, and how large it is there. */
export type RouteKey = [t: number, x: number, y: number, z: number, scale: number];

const SAMPLES = 260;

/**
 * The way of a drawing through the room. It depends on `t` alone, so it runs backwards as well.
 * Unlike the KeyframeTrack of the camera, it may swing out beyond a key, as flying things do.
 */
export class FlightPath {
  readonly start: number;
  readonly end: number;
  /** place and scale at even steps of t */
  private readonly samples: { place: THREE.Vector3; scale: number }[];

  constructor(keys: RouteKey[]) {
    this.start = keys[0][0];
    this.end = keys[keys.length - 1][0];
    const slopes = slopesOf(keys);
    this.samples = Array.from({ length: SAMPLES + 1 }, (_, sample) => {
      const t = lerp(this.start, this.end, sample / SAMPLES);
      const i = segmentAt(keys, t);
      const [from, to] = [keys[i], keys[i + 1]];
      const width = to[0] - from[0];
      const [, x, y, z, scale] = from.map((value, column) =>
        hermite(
          value,
          to[column],
          width * slopes[i][column],
          width * slopes[i + 1][column],
          (t - from[0]) / width,
        ),
      );
      return { place: fromBlender([x, y, z]), scale };
    });
  }

  placeAt(t: number) {
    const { from, to, share } = this.around(t);
    return from.place.clone().lerp(to.place, share);
  }

  scaleAt(t: number) {
    const { from, to, share } = this.around(t);
    return lerp(from.scale, to.scale, share);
  }

  private around(t: number) {
    const position = clamp((t - this.start) / (this.end - this.start)) * SAMPLES;
    const i = Math.min(SAMPLES - 1, Math.floor(position));
    return { from: this.samples[i], to: this.samples[i + 1], share: position - i };
  }
}

/** The index of the key before a moment. */
function segmentAt(keys: RouteKey[], t: number) {
  const segment = keys.slice(1, -1).findIndex(([keyT]) => t <= keyT);
  return segment < 0 ? keys.length - 2 : segment;
}

/** The change per t of every column at every key. The way starts at rest. */
function slopesOf(keys: RouteKey[]) {
  return keys.map((key, i) => {
    if (i === 0) return key.map(() => 0);
    const slopesBefore = slopesBetween(keys[i - 1], key);
    if (i === keys.length - 1) return slopesBefore;
    const slopesAfter = slopesBetween(key, keys[i + 1]);
    const timeBefore = key[0] - keys[i - 1][0];
    const timeAfter = keys[i + 1][0] - key[0];
    return slopesBefore.map(
      (before, column) =>
        (before * timeAfter + slopesAfter[column] * timeBefore) / (timeBefore + timeAfter),
    );
  });
}

const slopesBetween = (from: RouteKey, to: RouteKey) =>
  from.map((value, column) => (to[column] - value) / (to[0] - from[0]));
