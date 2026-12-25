import { repeatingTexture } from '../../effects/repeating-texture';
import { clamp, lerp } from '../../engine/math';

const SIZE = 256;

interface Channel {
  /** cells of the coarsest octave along one side */
  cells: number;
  octaves: number;
  seed: number;
  tone: (value: number) => number;
}

const contrast = (amount: number) => (value: number) => (value - 0.5) * amount + 0.5;

/** One kind of noise per colour channel. */
const CHANNELS: Channel[] = [
  // red: clouds
  { cells: 4, octaves: 5, seed: 1, tone: contrast(1.7) },
  // green: thin ridges, like ripples of sand
  { cells: 5, octaves: 5, seed: 20, tone: (value) => 1 - Math.abs(value - 0.5) * 5 },
  // blue: small clouds
  { cells: 14, octaves: 3, seed: 40, tone: contrast(1.7) },
  // alpha: large, soft clouds
  { cells: 3, octaves: 4, seed: 60, tone: contrast(1.8) },
];

/** Noise that repeats without a seam. All clouds and streams of sand here are cut from it. */
export function drawNoise() {
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  CHANNELS.forEach(({ cells, octaves, seed, tone }, channel) => {
    const values = new Float64Array(SIZE * SIZE);
    let weight = 0.5;
    let total = 0;
    for (let octave = 0; octave < octaves; octave++) {
      addOctave(values, cells << octave, seed + octave, weight);
      total += weight;
      weight *= 0.52;
    }
    values.forEach((value, i) => {
      pixels[i * 4 + channel] = 255 * clamp(tone(value / total));
    });
  });
  return repeatingTexture(pixels, SIZE);
}

function addOctave(values: Float64Array, cells: number, seed: number, weight: number) {
  const lattice = Float64Array.from({ length: cells * cells }, (_, i) =>
    hash(i % cells, Math.floor(i / cells), seed),
  );
  // where a pixel lies between two points of the lattice, the same for rows and columns
  const places = Array.from({ length: SIZE }, (_, pixel) => {
    const place = (pixel / SIZE) * cells;
    const before = Math.floor(place);
    return { before, after: (before + 1) % cells, share: ease(place - before) };
  });
  for (let row = 0; row < SIZE; row++) {
    const y = places[row];
    const above = y.before * cells;
    const below = y.after * cells;
    for (let column = 0; column < SIZE; column++) {
      const { before, after, share } = places[column];
      const upper = lerp(lattice[above + before], lattice[above + after], share);
      const lower = lerp(lattice[below + before], lattice[below + after], share);
      values[row * SIZE + column] += weight * lerp(upper, lower, y.share);
    }
  }
}

const ease = (x: number) => x * x * (3 - 2 * x);

/** A random number, 0..1, that is always the same for the same three integers. */
function hash(x: number, y: number, seed: number) {
  let bits = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967295;
}
