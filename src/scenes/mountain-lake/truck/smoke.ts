import * as THREE from 'three';
import { volumeTexture } from '../../../effects/volume-texture';
import { lerp } from '../../../engine/math';

const SIZE = 48;
const CELLS = 16;

/**
 * Two octaves of noise in one cube that repeats: soft clouds and a grain three times finer. The
 * march through the mist gets both with a single look.
 */
export function drawSmoke() {
  const clouds = Float32Array.from({ length: CELLS ** 3 }, Math.random);
  const values = new Uint8Array(SIZE ** 3);
  let i = 0;
  for (let z = 0; z < SIZE; z++) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const cloud = readBetween(clouds, x / 3, y / 3, z / 3);
        values[i++] = 255 * (0.65 * cloud + 0.35 * Math.random());
      }
    }
  }
  return volumeTexture(values, SIZE, THREE.RedFormat);
}

/** Reads a cube of numbers between its cells, and beyond its end from the start again. */
function readBetween(cube: Float32Array, x: number, y: number, z: number) {
  const left = Math.floor(x);
  const bottom = Math.floor(y);
  const back = Math.floor(z);
  const right = (left + 1) % CELLS;
  const rowAlongX = (row: number, layer: number) => {
    const start = CELLS * ((row % CELLS) + CELLS * (layer % CELLS));
    return lerp(cube[start + left], cube[start + right], x - left);
  };
  const layerAt = (layer: number) =>
    lerp(rowAlongX(bottom, layer), rowAlongX(bottom + 1, layer), y - bottom);
  return lerp(layerAt(back), layerAt(back + 1), z - back);
}
