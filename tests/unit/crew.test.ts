import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { FILM } from '../../src/content/film';
import type { SetInfo } from '../../src/engine/types';
import { CHAIRS, lampLevel, strikesAt } from '../../src/scenes/crew/cues';

const LAMPS = Array.from({ length: CHAIRS }, (_, lamp) => lamp);
const levelsAt = (t: number) => LAMPS.map((lamp) => lampLevel(lamp, t));

test('every name has a chair, a canvas and a lamp in the baked set', () => {
  const { anchors, extra } = JSON.parse(
    readFileSync('public/sets/crew/set.json', 'utf8'),
  ) as SetInfo;
  expect(FILM.chairs).toHaveLength(CHAIRS);
  expect(extra.chair_backs).toHaveLength(CHAIRS);
  const expected = LAMPS.flatMap((i) => [`chair_back_${i}`, `chair_foot_${i}`, `lamp_${i}`]);
  expect(Object.keys(anchors)).toEqual(expect.arrayContaining(expected));
});

describe('the lamps', () => {
  test('strike one after the other', () => {
    for (const lamp of LAMPS) {
      const levels = levelsAt(strikesAt(lamp));
      expect(levels.findIndex((level) => level === 0)).toBe(lamp);
      expect(levels.slice(lamp)).toEqual(Array(CHAIRS - lamp).fill(0));
    }
  });

  test('leave the light to the newest one', () => {
    for (const lamp of LAMPS.slice(1)) {
      const levels = levelsAt(strikesAt(lamp) + 0.028);
      expect(levels[lamp]).toBeGreaterThan(0.95);
      expect(Math.max(...levels.slice(0, lamp))).toBeLessThan(0.3);
    }
  });

  test('burn together for the group picture and go out together', () => {
    expect(levelsAt(0.8)).toEqual(Array(CHAIRS).fill(1));
    expect(levelsAt(0.9)).toEqual(Array(CHAIRS).fill(0));
  });
});
