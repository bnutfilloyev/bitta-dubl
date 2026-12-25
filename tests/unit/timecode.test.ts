import { expect, test } from 'vitest';
import { timecode } from '../../src/engine/timecode';

const FRAMES = 553 * 24;

test('the film starts at zero and ends after 9 minutes and 13 seconds', () => {
  expect(timecode(0)).toBe('00:00:00:00');
  expect(timecode(1)).toBe('00:09:13:00');
});

test('frames run from 0 to 23 and then become a second', () => {
  expect(timecode(23.5 / FRAMES)).toBe('00:00:00:23');
  expect(timecode(24.5 / FRAMES)).toBe('00:00:01:00');
});

test('seconds become minutes', () => {
  expect(timecode((61 * 24 + 0.5) / FRAMES)).toBe('00:01:01:00');
});
