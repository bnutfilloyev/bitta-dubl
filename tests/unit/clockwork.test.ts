import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { SetInfo } from '../../src/engine/types';
import { CATCHES_AT, flameAt, thawedAt } from '../../src/scenes/clockwork/lanterns/schedule';
import type { ClockPiece } from '../../src/scenes/clockwork/mechanism/cut-part';
import { GEARS } from '../../src/scenes/clockwork/mechanism/gear-train';
import { movementAt } from '../../src/scenes/clockwork/mechanism/movement';

const TIMELINE = Array.from({ length: 501 }, (_, i) => i / 500);

test('the gear train of the scene is the one that was baked', () => {
  const info = JSON.parse(readFileSync('public/sets/clockwork/set.json', 'utf8')) as SetInfo;
  const pieces = Object.values(info.extra.parts as Record<string, ClockPiece[]>).flat();
  for (const { center, rate } of Object.values(GEARS)) {
    expect(pieces).toContainEqual(
      expect.objectContaining({
        center: [expect.closeTo(center[0], 6), expect.closeTo(center[1], 6)],
        rate: expect.closeTo(rate, 6) as number,
      }),
    );
  }
});

describe('the movement', () => {
  test('goes from ten o’clock to noon', () => {
    const fullTurns = (t: number) => movementAt(t, 0).turn / (Math.PI * 2);
    expect(fullTurns(0)).toBe(0);
    expect(fullTurns(0.92)).toBeCloseTo(2, 1);
  });

  test('never turns back while the film goes forward', () => {
    const turns = TIMELINE.map((t) => movementAt(t, 0).turn);
    expect(turns).toEqual([...turns].sort((a, b) => a - b));
  });
});

describe('the lanterns', () => {
  test('are dark at first and all burn steadily at the end', () => {
    expect(CATCHES_AT.map((catchesAt) => flameAt(0.45, catchesAt))).toEqual(Array(7).fill(0));
    expect(CATCHES_AT.map((catchesAt) => flameAt(0.9, catchesAt))).toEqual(Array(7).fill(1));
  });

  test('warm one seventh of the rim each', () => {
    expect(thawedAt(0.45)).toBe(0);
    expect(thawedAt(0.55)).toBe(1);
    expect(thawedAt(0.9)).toBe(7);
  });
});
