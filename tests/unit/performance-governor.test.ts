import { beforeEach, expect, test, vi } from 'vitest';
import { PerformanceGovernor, type GovernedEngine } from '../../src/engine/performance-governor';
import type { Quality } from '../../src/engine/types';

const FULL_QUALITY: Quality = {
  tier: 'high',
  pixelRatio: 2,
  textureSuffix: '',
  msaa: 4,
  particles: 1,
  touch: true,
  reducedMotion: false,
};
const LOWEST_TIER = { tier: 'low', textureSuffix: '_m', particles: 0.35 } as const;
const REFRESH_MS = 1000 / 60;

/** A phone that needs `cost` milliseconds for a picture. */
class Phone implements GovernedEngine {
  readonly governor: PerformanceGovernor;

  constructor(
    public cost: (pixelRatio: number) => number,
    public quality = FULL_QUALITY,
  ) {
    this.governor = new PerformanceGovernor(this);
  }

  timeFrame() {
    return this.cost(this.quality.pixelRatio);
  }

  setSharpness(pixelRatio: number, msaa: number) {
    this.quality = { ...this.quality, pixelRatio, msaa };
  }

  play(seconds: number, shortestFrame = REFRESH_MS) {
    let time = 0;
    while (time < seconds) {
      const dt = Math.max(shortestFrame, this.cost(this.quality.pixelRatio)) / 1000;
      this.governor.observe(dt);
      time += dt;
    }
  }
}

beforeEach(() => {
  vi.stubGlobal('document', { hidden: false });
});

test('a fast machine keeps the full picture', () => {
  const phone = new Phone(() => 9);
  const setSharpness = vi.spyOn(phone, 'setSharpness');
  phone.governor.rehearse();
  phone.play(60);
  expect(setSharpness).not.toHaveBeenCalled();
  expect(phone.quality).toEqual(FULL_QUALITY);
});

test('a weak machine loses resolution, and only as much as it needs', () => {
  const phone = new Phone((pixelRatio) => 12 * pixelRatio ** 2);
  phone.play(60);
  expect(phone.quality.pixelRatio).toBeCloseTo(2 * 0.8 ** 2);
  expect(phone.quality.tier).toBe('high');
});

test('a very weak machine loses textures and effects, too', () => {
  const phone = new Phone((pixelRatio) => 30 * pixelRatio ** 2);
  phone.play(60);
  expect(phone.quality).toMatchObject({ tier: 'low', pixelRatio: 1, msaa: 0 });
});

test('a machine at its lowest quality is not timed again and again', () => {
  const phone = new Phone((pixelRatio) => 60 * pixelRatio ** 2);
  phone.play(30);
  expect(phone.quality).toMatchObject({ tier: 'low', pixelRatio: 1 });
  const timeFrame = vi.spyOn(phone, 'timeFrame');
  phone.play(60);
  expect(timeFrame).not.toHaveBeenCalled();
});

test('a machine that has no pixels to spare gives up textures and effects, then is left alone', () => {
  const phone = new Phone(() => 40, { ...FULL_QUALITY, pixelRatio: 1 });
  phone.play(30);
  expect(phone.quality).toEqual({ ...FULL_QUALITY, ...LOWEST_TIER, pixelRatio: 1 });
  const timeFrame = vi.spyOn(phone, 'timeFrame');
  phone.play(60);
  expect(timeFrame).not.toHaveBeenCalled();
});

test('a frame rate capped by the browser costs nothing', () => {
  const phone = new Phone(() => 9);
  const setSharpness = vi.spyOn(phone, 'setSharpness');
  phone.play(60, 1000 / 30);
  expect(setSharpness).not.toHaveBeenCalled();
  expect(phone.quality).toEqual(FULL_QUALITY);
});

test('one step comes back after a calm time, and only one', () => {
  let load = 3;
  const phone = new Phone((pixelRatio) => load * 4 * pixelRatio ** 2);
  phone.play(20);
  const inTheBadMoment = phone.quality.pixelRatio;
  load = 1;
  phone.play(10);
  expect(phone.quality.pixelRatio).toBe(inTheBadMoment);
  phone.play(10);
  expect(phone.quality.pixelRatio).toBeCloseTo(inTheBadMoment / 0.8);
  phone.play(60);
  expect(phone.quality.pixelRatio).toBeCloseTo(inTheBadMoment / 0.8);
});

test('the full picture comes back when fewer pixels do not help', () => {
  const phone = new Phone(() => 40);
  phone.play(5);
  expect(phone.quality.pixelRatio).toBeLessThan(2);
  phone.play(60);
  expect(phone.quality).toEqual(FULL_QUALITY);
});

test('the full picture comes back even with the last look at a capped rate', () => {
  const cappedInterval = 50;
  let cost = 9;
  const phone = new Phone(() => cost);
  const timeFrame = vi.spyOn(phone, 'timeFrame');
  while (timeFrame.mock.calls.length < 5) phone.play(1, cappedInterval);
  cost = 45;
  while (phone.quality.pixelRatio === 2) phone.play(1, cappedInterval);
  cost = 9;
  phone.play(60, cappedInterval);
  expect(phone.quality).toEqual(FULL_QUALITY);
  expect(timeFrame).toHaveBeenCalledTimes(7);
});

test('a machine without a chance starts lighter', () => {
  const phone = new Phone((pixelRatio) => 40 * pixelRatio ** 2);
  phone.governor.rehearse();
  expect(phone.quality).toMatchObject({ tier: 'low', pixelRatio: 1 });
});

test('a page in the background is not judged', () => {
  vi.stubGlobal('document', { hidden: true });
  const phone = new Phone(() => 200);
  phone.governor.rehearse();
  phone.play(60);
  expect(phone.quality).toEqual(FULL_QUALITY);
});
