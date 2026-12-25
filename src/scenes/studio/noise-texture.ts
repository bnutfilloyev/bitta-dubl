import { repeatingTexture } from '../../effects/repeating-texture';
import { lerp } from '../../engine/math';
import { seededRandom } from '../../engine/random';

const SIZE = 256;

/** One kind of noise per colour channel. */
const CHANNELS = [
  { cells: 6, octaves: 2 },
  { cells: 6, octaves: 4 },
  { cells: 8, octaves: 4 },
  { cells: 5, octaves: 4 },
];

/** Noise that repeats without a seam. Computed in the shader it would be too slow for the fire. */
export function drawNoise() {
  const random = seededRandom(9);
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  CHANNELS.forEach(({ cells, octaves }, channel) => {
    const values = new Float32Array(SIZE * SIZE);
    for (let octave = 0; octave < octaves; octave++) {
      addOctave(values, cells << octave, 0.5 ** octave, random);
    }
    const low = values.reduce((a, b) => Math.min(a, b));
    const high = values.reduce((a, b) => Math.max(a, b));
    values.forEach((value, i) => {
      pixels[i * 4 + channel] = ((value - low) / (high - low)) * 255;
    });
  });
  return repeatingTexture(pixels, SIZE);
}

function addOctave(values: Float32Array, cells: number, weight: number, random: () => number) {
  const lattice = Float32Array.from({ length: cells * cells }, random);
  const at = (x: number, y: number) => lattice[(y % cells) * cells + (x % cells)];
  for (let row = 0; row < SIZE; row++) {
    const y = (row / SIZE) * cells;
    const j = Math.floor(y);
    const v = ease(y - j);
    for (let column = 0; column < SIZE; column++) {
      const x = (column / SIZE) * cells;
      const i = Math.floor(x);
      const u = ease(x - i);
      const upper = lerp(at(i, j), at(i + 1, j), u);
      const lower = lerp(at(i, j + 1), at(i + 1, j + 1), u);
      values[row * SIZE + column] += weight * lerp(upper, lower, v);
    }
  }
}

/** Perlin's fade curve: flat at both ends in the first and the second derivative. */
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
