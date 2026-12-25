import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { fromBlender } from '../../src/engine/ring';
import type { SceneContext, SetInfo } from '../../src/engine/types';
import { CHANNELS, cloudValues, SIZE } from '../../src/scenes/laboratory/cloud-noise';
import { cuesAt, MISHAP } from '../../src/scenes/laboratory/cues';
import { readLayout } from '../../src/scenes/laboratory/layout';

const SECONDS = Array.from({ length: 200 }, (_, i) => i / 20);

describe('the story', () => {
  test('is green before the mishap and pink after it', () => {
    expect(cuesAt(MISHAP - 0.02, 0)).toMatchObject({ pink: 0, burst: 0, wave: 0 });
    expect(cuesAt(MISHAP + 0.06, 0)).toMatchObject({ pink: 1, burst: 1 });
    expect(cuesAt(MISHAP, 0).flash).toBe(1);
  });

  test('has no heartbeat before there is a heart', () => {
    const strongestBeat = (t: number) => Math.max(...SECONDS.map((time) => cuesAt(t, time).beat));
    expect(strongestBeat(0.5)).toBe(0);
    expect(strongestBeat(0.7)).toBeGreaterThan(0.9);
  });
});

test('the pipe of the baked set runs from the flask to the outlet without a gap', () => {
  const info = JSON.parse(readFileSync('public/sets/laboratory/set.json', 'utf8')) as SetInfo;
  const anchors = Object.fromEntries(
    Object.entries(info.anchors).map(([name, point]) => [name, fromBlender(point)]),
  );
  const { pipe, mouth, flask } = readLayout({ info, anchors } as SceneContext);
  const steps = pipe.slice(1).map((point, i) => point.distanceTo(pipe[i]));
  expect(Math.max(...steps)).toBeLessThan(0.2);
  expect(Math.min(...steps)).toBeGreaterThan(0);
  expect(pipe[0].y).toBeLessThan(mouth.y);
  expect(pipe[0].y).toBeGreaterThan(flask.y);
});

test('the clouds repeat without a seam', () => {
  const values = cloudValues();
  const at = (x: number, y: number, z: number) => values[((z * SIZE + y) * SIZE + x) * CHANNELS];
  /** the largest step between two neighbours, x to x + 1 */
  const roughness = (x: number) => {
    let largest = 0;
    for (let y = 0; y < SIZE; y++) {
      for (let z = 0; z < SIZE; z++) {
        largest = Math.max(largest, Math.abs(at(x, y, z) - at((x + 1) % SIZE, y, z)));
      }
    }
    return largest;
  };
  const inside = Array.from({ length: SIZE - 1 }, (_, x) => roughness(x));
  expect(roughness(SIZE - 1)).toBeLessThanOrEqual(Math.max(...inside));
});
