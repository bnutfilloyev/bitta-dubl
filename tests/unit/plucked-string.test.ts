import { expect, test } from 'vitest';
import { fillPluckedString } from '../../src/audio/plucked-string';

const PERIOD = 100;

/** The same uneven burst in every run. */
const burst = Float32Array.from({ length: PERIOD }, (_, i) => Math.sin(i * i));
const samples = new Float32Array(PERIOD * 200);
fillPluckedString(samples, burst);

const loudness = (from: number) =>
  Math.hypot(...samples.subarray(from, from + PERIOD)) / Math.sqrt(PERIOD);

/** How well the string repeats itself after so many samples, 1 = exactly. */
function likeness(distance: number) {
  let product = 0;
  let energy = 0;
  for (let i = PERIOD; i < PERIOD * 5; i++) {
    product += samples[i] * samples[i + distance];
    energy += samples[i] ** 2;
  }
  return product / energy;
}

test('the length of the burst sets the pitch', () => {
  expect(likeness(PERIOD)).toBeGreaterThan(0.8);
  expect(likeness(PERIOD / 2)).toBeLessThan(0.5);
});

test('the string starts without a click and dies away', () => {
  expect(samples[0]).toBe(0);
  expect(loudness(PERIOD * 100)).toBeLessThan(loudness(PERIOD) / 4);
  expect(loudness(PERIOD * 199)).toBeLessThan(loudness(PERIOD * 100));
});
