import { describe, expect, test, vi } from 'vitest';
import { afterCrash, detectQuality, lighter } from '../../src/engine/quality';

interface Device {
  touch?: boolean;
  reducedMotion?: boolean;
  screen: [width: number, height: number];
  pixelRatio: number;
  /** in GB, only Chrome tells it */
  memory?: number;
  cores?: number;
  /** false for browsers from before 2023 */
  popover?: boolean;
  webgpu?: boolean;
}

const IPHONE_15: Device = { touch: true, screen: [393, 852], pixelRatio: 3, webgpu: true };
const IPHONE_SE: Device = { touch: true, screen: [375, 667], pixelRatio: 2, webgpu: true };
const IPHONE_ON_IOS_16: Device = { ...IPHONE_15, popover: false };
const IPAD_NEW: Device = { touch: true, screen: [820, 1180], pixelRatio: 2, webgpu: true };
const IPAD_OLD: Device = { touch: true, screen: [810, 1080], pixelRatio: 2 };
const ANDROID: Device = { touch: true, screen: [412, 915], pixelRatio: 2.6, memory: 8 };
const MACBOOK: Device = { screen: [1512, 982], pixelRatio: 2, cores: 10 };
const OFFICE_LAPTOP: Device = { screen: [1366, 768], pixelRatio: 1, memory: 4, cores: 4 };

function qualityOn(device: Device, search = '') {
  const { touch, reducedMotion, screen, pixelRatio, memory, webgpu } = device;
  const { cores = 8, popover = true } = device;
  const matching = new Map([
    ['(pointer: coarse)', touch],
    ['(prefers-reduced-motion: reduce)', reducedMotion],
  ]);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: matching.get(query) ?? false }));
  vi.stubGlobal('innerWidth', screen[0]);
  vi.stubGlobal('innerHeight', screen[1]);
  vi.stubGlobal('devicePixelRatio', pixelRatio);
  vi.stubGlobal('location', { search });
  vi.stubGlobal('HTMLElement', { prototype: popover ? { popover: null } : {} });
  vi.stubGlobal('navigator', {
    hardwareConcurrency: cores,
    ...(memory && { deviceMemory: memory }),
    ...(webgpu && { gpu: {} }),
  });
  return detectQuality();
}

describe('the quality a device starts with', () => {
  test.each([
    ['a recent iPhone', IPHONE_15, 'high', 2],
    ['an iPhone with a 2x screen', IPHONE_SE, 'mid', 2],
    ['an iPhone on iOS 16', IPHONE_ON_IOS_16, 'low', 1.5],
    ['an iPad with WebGPU', IPAD_NEW, 'high', 1.6],
    ['an iPad without WebGPU', IPAD_OLD, 'mid', 1.6],
    ['an Android phone with 8 GB', ANDROID, 'high', 2],
    ['an Android phone with 4 GB', { ...ANDROID, memory: 4 }, 'mid', 2],
    ['an Android phone with 2 GB', { ...ANDROID, memory: 2 }, 'low', 1.5],
    ['a MacBook', MACBOOK, 'high', 1.6],
    ['an office laptop', OFFICE_LAPTOP, 'mid', 1],
  ] as const)('%s', (_, device, tier, pixelRatio) => {
    expect(qualityOn(device)).toMatchObject({ tier, pixelRatio });
  });

  test('only the high tier loads full-size textures', () => {
    expect(qualityOn(MACBOOK).textureSuffix).toBe('');
    expect(qualityOn(OFFICE_LAPTOP).textureSuffix).toBe('_m');
  });

  test('?q= wins over what the device is, and nonsense in it is ignored', () => {
    expect(qualityOn(MACBOOK, '?q=low').tier).toBe('low');
    expect(qualityOn(IPHONE_ON_IOS_16, '?q=high').tier).toBe('high');
    expect(qualityOn(MACBOOK, '?q=best').tier).toBe('high');
  });

  test('the wish for less motion is respected', () => {
    expect(qualityOn({ ...MACBOOK, reducedMotion: true }).reducedMotion).toBe(true);
  });
});

test('a phone can go down to the low tier, a computer stops at the middle one', () => {
  const phone = qualityOn(IPHONE_15);
  expect([lighter(phone), lighter(lighter(phone))].map(({ tier }) => tier)).toEqual(['mid', 'low']);
  const computer = qualityOn(MACBOOK);
  expect(lighter(lighter(computer)).tier).toBe('mid');
});

test('every crash makes the next start lighter', () => {
  const quality = qualityOn(IPHONE_15);
  expect(afterCrash(quality, 0)).toEqual(quality);
  expect(afterCrash(quality, 1)).toMatchObject({ tier: 'mid', pixelRatio: 1.5, msaa: 4 });
  expect(afterCrash(quality, 2)).toMatchObject({ tier: 'low', pixelRatio: 1.25, msaa: 0 });
});
