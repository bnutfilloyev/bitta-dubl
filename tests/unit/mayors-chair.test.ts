import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { fromBlender } from '../../src/engine/ring';
import type { SetInfo } from '../../src/engine/types';
import { cuesAt } from '../../src/scenes/mayors-chair/cues';
import { wakeTiredLamp } from '../../src/scenes/mayors-chair/lamps/tired-lamp';
import { readLayout } from '../../src/scenes/mayors-chair/layout';
import { reachedAt, STAR_HITS, waveRadius } from '../../src/scenes/mayors-chair/wave';

const SECONDS = Array.from({ length: 200 }, (_, i) => i / 10);

describe('the wave of paint', () => {
  test('is where a lamp stands at the moment the lamp lights up', () => {
    for (const metres of [0.5, 3, 8, 13]) {
      expect(waveRadius(reachedAt(metres))).toBeCloseTo(metres, 6);
    }
  });

  test('starts when the star hits and reaches every lamp of the set', () => {
    const info = JSON.parse(readFileSync('public/sets/mayors-chair/set.json', 'utf8')) as SetInfo;
    const anchors = { chair: fromBlender(info.anchors.chair) };
    const { impact, cityLights, wallLamps } = readLayout({ info, anchors });
    const lamps = [...wallLamps, ...cityLights.map(({ position }) => position)];
    const farthest = Math.max(...lamps.map((lamp) => lamp.distanceTo(impact)));
    expect(waveRadius(STAR_HITS)).toBe(0);
    expect(waveRadius(1)).toBeGreaterThan(farthest);
  });
});

test('a tired lamp is dark at first and burns steadily at the end', () => {
  const levelsAt = (t: number) => SECONDS.map((time) => wakeTiredLamp(t, 0.2, 0.3, time, 5));
  expect(new Set(levelsAt(0.2))).toEqual(new Set([0]));
  expect(new Set(levelsAt(0.25)).size).toBe(2);
  expect(new Set(levelsAt(0.3))).toEqual(new Set([1]));
});

test('the chair floats in full light when it has turned to us', () => {
  const { chair, spotlight } = cuesAt(0.7, 0);
  expect(chair).toMatchObject({ lift: 1, turnedAway: 0 });
  expect(spotlight).toBe(1);
});
