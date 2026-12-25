import { describe, expect, test } from 'vitest';
import { fromBlender } from '../../src/engine/ring';
import type { Drawing } from '../../src/scenes/classroom/drawings/drawing';
import { onBoard } from '../../src/scenes/classroom/drawings/painting';
import { createCast } from '../../src/scenes/classroom/flight/cast';
import { leaderAt } from '../../src/scenes/classroom/flock/flock-route';
import { bellAt } from '../../src/scenes/classroom/light/fixtures';

const cast = createCast();
const METRES_PER_PIXEL = onBoard([1, 0])[0] - onBoard([0, 0])[0];
/** in pixels of the painting */
const SOFT_EDGE = 3;

/** The painted points of a drawing in pixels of the painting. */
function paintedPixels({ lines, center, tilt }: Drawing) {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return lines
    .filter((line) => !line.isAdded)
    .flatMap(({ points }) => points)
    .map(([x, y]) => [
      center[0] + (x * cos - y * sin) / METRES_PER_PIXEL,
      center[1] - (x * sin + y * cos) / METRES_PER_PIXEL,
    ]);
}

/** How far a pixel lies outside of the strokes of the sponge. */
const outsideSmears = ({ smears }: Drawing, [x, y]: number[]) =>
  Math.min(
    ...smears.map(([fromX, fromY, toX, toY, radius]) => {
      const [wayX, wayY] = [toX - fromX, toY - fromY];
      const along = ((x - fromX) * wayX + (y - fromY) * wayY) / (wayX ** 2 + wayY ** 2);
      const t = Math.min(1, Math.max(0, along));
      return Math.hypot(x - fromX - wayX * t, y - fromY - wayY * t) - radius;
    }),
  );

describe.each(Object.entries(cast))('the %s', (_, { drawing, path }) => {
  test('leaves nothing on the board that the sponge would miss', () => {
    const outside = paintedPixels(drawing).map((pixel) => outsideSmears(drawing, pixel));
    expect(Math.max(...outside)).toBeLessThan(SOFT_EDGE);
  });

  test('takes off from its place on the painting', () => {
    const painted = fromBlender(onBoard(drawing.center));
    expect(path.placeAt(path.start).distanceTo(painted)).toBeLessThan(1e-6);
    expect(path.scaleAt(path.start)).toBeCloseTo(1, 6);
  });
});

test('the bell is dark before the bicycle needs the lamp they share', () => {
  expect(bellAt(0.35)).toBe(1);
  expect(bellAt(cast.bicycle.path.start)).toBe(0);
});

test('the paper planes never fly backwards', () => {
  const shares = Array.from({ length: 501 }, (_, i) => leaderAt(i / 500));
  expect(shares).toEqual([...shares].sort((a, b) => a - b));
});
