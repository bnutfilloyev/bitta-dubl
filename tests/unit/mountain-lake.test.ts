import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import type { SetInfo } from '../../src/engine/types';
import { BACKDROP } from '../../src/scenes/mountain-lake/layout';
import { CenterLine, SAMPLES, STEP } from '../../src/scenes/mountain-lake/scarf/center-line';
import { flownAt } from '../../src/scenes/mountain-lake/scarf/flight';

test('the backdrop in the code is the one that was baked', () => {
  const { extra } = JSON.parse(
    readFileSync('public/sets/mountain-lake/set.json', 'utf8'),
  ) as SetInfo;
  expect(extra.backdrop).toEqual(BACKDROP);
});

test.each([
  ['tied in a calm', 0, 0],
  ['tied in a gale', 1, 0],
  ['coming loose', 0.8, 0.5],
  ['loose', 1, 1],
])('the scarf keeps its length: %s', (_, gust, loose) => {
  const line = new CenterLine(0.05);
  for (const time of [0, 3.7, 9]) {
    line.lay({ time, place: new THREE.Vector3(0, 1.8, -6), heading: 1, climb: 0.1, gust, loose });
    const pointAt = (sample: number) => new THREE.Vector3().fromArray(line.data, sample * 4);
    for (let i = 1; i < SAMPLES; i++) {
      expect(pointAt(i).distanceTo(pointAt(i - 1))).toBeCloseTo(STEP, 5);
    }
  }
});

describe.each([
  ['wide', false],
  ['upright', true],
])('the flight of the scarf on a %s screen', (_, isUpright) => {
  test('starts at the tree and never turns back', () => {
    const inScene = Array.from({ length: 201 }, (_, i) => flownAt(0.8 + i / 1000, 0, isUpright));
    const inGap = Array.from({ length: 101 }, (_, i) => flownAt(1, i / 100, isUpright));
    const flight = [...inScene, ...inGap];
    expect(flight[0]).toBe(0);
    expect(flight).toEqual([...flight].sort((a, b) => a - b));
  });

  test('ends at the next set', () => {
    expect(flownAt(1, 1, isUpright)).toBeCloseTo(1, 2);
  });
});
