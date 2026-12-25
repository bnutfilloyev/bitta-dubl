import * as THREE from 'three';
import { volumeTexture } from '../../effects/volume-texture';
import { clamp, lerp } from '../../engine/math';
import { seededRandom } from '../../engine/random';

export const SIZE = 48;
export const CHANNELS = 2;

const OCTAVES = [
  { cells: 4, weight: 0.54 },
  { cells: 8, weight: 0.28 },
  { cells: 16, weight: 0.18 },
];

/**
 * Two independent clouds that repeat in all directions, one per channel. One texture read
 * replaces dozens of hashes in the ray marches.
 */
export const cloudNoise = () => volumeTexture(cloudValues(), SIZE, THREE.RGFormat);

/** Exported for the test. */
export function cloudValues() {
  const random = seededRandom(7);
  const texels = new Uint8Array(SIZE ** 3 * CHANNELS);
  for (let channel = 0; channel < CHANNELS; channel++) {
    const cloud = new Float32Array(SIZE ** 3);
    for (const { cells, weight } of OCTAVES) addOctave(cloud, cells, weight, random);
    cloud.forEach((value, i) => {
      texels[i * CHANNELS + channel] = clamp((value - 0.5) * 1.7 + 0.5) * 255;
    });
  }
  return texels;
}

/** Random numbers on a lattice, blended softly in between. */
function addOctave(cloud: Float32Array, cells: number, weight: number, random: () => number) {
  const lattice = Float32Array.from({ length: cells ** 3 }, random);
  // the three axes are cut in the same way
  const cuts = Array.from({ length: SIZE }, (_, i) => {
    const x = (i * cells) / SIZE;
    const cell = Math.floor(x);
    const f = x - cell;
    return { cell, next: (cell + 1) % cells, blend: f * f * (3 - 2 * f) };
  });
  let texel = 0;
  for (const z of cuts) {
    for (const y of cuts) {
      const near = (z.cell * cells + y.cell) * cells;
      const nearAbove = (z.cell * cells + y.next) * cells;
      const far = (z.next * cells + y.cell) * cells;
      const farAbove = (z.next * cells + y.next) * cells;
      for (const { cell, next, blend } of cuts) {
        const front = lerp(
          lerp(lattice[near + cell], lattice[near + next], blend),
          lerp(lattice[nearAbove + cell], lattice[nearAbove + next], blend),
          y.blend,
        );
        const back = lerp(
          lerp(lattice[far + cell], lattice[far + next], blend),
          lerp(lattice[farAbove + cell], lattice[farAbove + next], blend),
          y.blend,
        );
        cloud[texel++] += weight * lerp(front, back, z.blend);
      }
    }
  }
}
