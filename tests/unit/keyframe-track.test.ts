import { expect, test } from 'vitest';
import { KeyframeTrack } from '../../src/engine/keyframe-track';
import { lerp } from '../../src/engine/math';

// uneven spacing, a flat piece, turns in both directions
const rows = [
  [0, 5, 1],
  [1, 8, 1],
  [1.2, 2, 4],
  [4, 2, 9],
  [5, -3, 9.5],
  [9, 10, 20],
];
const track = new KeyframeTrack(rows);

/** The values in one column at many places between two positions. */
const valuesBetween = (from: number, to: number, column: number) =>
  Array.from({ length: 101 }, (_, i) => track.sample(lerp(from, to, i / 100), [])[column]);

test('passes through every key', () => {
  for (const [position, ...values] of rows) {
    const sampled = track.sample(position, []).slice(1);
    sampled.forEach((value, i) => expect(value).toBeCloseTo(values[i], 10));
  }
});

test('never goes beyond the two keys it is between', () => {
  for (let i = 1; i < rows.length; i++) {
    const [[start, from], [end, to]] = [rows[i - 1], rows[i]];
    const values = valuesBetween(start, end, 1);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(Math.min(from, to) - 1e-9);
    expect(Math.max(...values)).toBeLessThanOrEqual(Math.max(from, to) + 1e-9);
  }
});

test('never turns back between keys that go one way', () => {
  const values = valuesBetween(0, 9, 2);
  values.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(values[i] - 1e-9));
});

test('moves through a key without a jump in speed', () => {
  const speedAt = (position: number) =>
    (track.sample(position + 1e-5, [])[2] - track.sample(position - 1e-5, [])[2]) / 2e-5;
  expect(speedAt(4 - 1e-3)).toBeCloseTo(speedAt(4 + 1e-3), 1);
});

test('stands still before the first key and after the last one', () => {
  expect(track.sample(-2, []).slice(1)).toEqual([5, 1]);
  expect(track.sample(30, []).slice(1)).toEqual([10, 20]);
});
