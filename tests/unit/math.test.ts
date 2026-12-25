import { expect, test } from 'vitest';
import { approach, clamp, lerp, plateau, smoothstep } from '../../src/engine/math';

test('clamp keeps a number inside 0..1 unless told otherwise', () => {
  expect([-3, 0.4, 7].map((x) => clamp(x))).toEqual([0, 0.4, 1]);
  expect(clamp(7, 0, 5)).toBe(5);
});

test('smoothstep eases from 0 to 1 between its edges and stands still outside', () => {
  const values = [-1, 2, 3, 4, 9].map((x) => smoothstep(2, 4, x));
  expect(values).toEqual([0, 0, 0.5, 1, 1]);
  const [atStart, inMiddle] = [2, 3].map((x) => smoothstep(2, 4, x + 0.01) - smoothstep(2, 4, x));
  expect(atStart).toBeLessThan(inMiddle / 10);
});

test('plateau rises, holds and falls', () => {
  const values = [0, 1.5, 3, 5, 6.5, 8].map((x) => plateau(x, 1, 2, 6, 7));
  expect(values).toEqual([0, 0.5, 1, 1, 0.5, 0]);
});

test('approach covers the same distance at any frame rate', () => {
  const travel = (frames: number) => {
    let position = 0;
    for (let i = 0; i < frames; i++) position = lerp(position, 1, approach(5, 1 / frames));
    return position;
  };
  expect(travel(24)).toBeCloseTo(travel(120), 10);
});
