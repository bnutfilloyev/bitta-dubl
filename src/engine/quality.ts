import type { Quality } from './types';

type Tier = Quality['tier'];

const PARTICLES: Record<Tier, number> = { high: 1, mid: 0.6, low: 0.35 };

const textureSuffix = (tier: Tier) => (tier === 'high' ? '' : '_m');

/** A touch screen that is small, however sharp it is. */
export const isPhone = () =>
  matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600;

/**
 * The full film is the rule, on phones too. Only a device that is known to be old or short of
 * memory starts lighter. All others lose quality only when measured, see PerformanceGovernor.
 * `?q=high|mid|low` forces a tier.
 */
export function detectQuality(): Quality {
  const touch = matchMedia('(pointer: coarse)').matches;
  const phone = isPhone();
  // Safari does not tell its memory
  const memory = (navigator as { deviceMemory?: number }).deviceMemory;
  const tier = forcedTier() ?? (touch ? mobileTier(phone, memory) : desktopTier(memory));
  return {
    tier,
    touch,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    pixelRatio: Math.min(devicePixelRatio, maxPixelRatio(tier, touch, phone)),
    textureSuffix: textureSuffix(tier),
    msaa: tier === 'low' && memory && memory <= 4 ? 0 : 4,
    particles: PARTICLES[tier],
  };
}

/** The same quality, one class lighter. A desktop computer keeps at least the middle class. */
export function lighter(quality: Quality): Quality {
  if (quality.tier === 'high') return withTier(quality, 'mid');
  return quality.touch ? withTier(quality, 'low') : quality;
}

/** Settings for a page that has broken off before. */
export function afterCrash(quality: Quality, crashes: number): Quality {
  if (!crashes) return quality;
  if (crashes === 1 && quality.tier === 'high') {
    return { ...withTier(quality, 'mid'), pixelRatio: Math.min(quality.pixelRatio, 1.5) };
  }
  return { ...withTier(quality, 'low'), pixelRatio: Math.min(quality.pixelRatio, 1.25), msaa: 0 };
}

const withTier = (quality: Quality, tier: Tier): Quality => ({
  ...quality,
  tier,
  textureSuffix: textureSuffix(tier),
  particles: PARTICLES[tier],
});

function forcedTier(): Tier | undefined {
  const value = new URLSearchParams(location.search).get('q');
  return value === 'high' || value === 'mid' || value === 'low' ? value : undefined;
}

function mobileTier(phone: boolean, memory: number | undefined): Tier {
  const beforePopover = !('popover' in HTMLElement.prototype); // iOS 16, Chrome of 2022
  if (beforePopover || (memory && memory < 4)) return 'low';
  if (memory) return memory >= 8 ? 'high' : 'mid';
  // iPhones since the 12 have a 3x screen, except the SE. iPads since iPadOS 26 have WebGPU
  const recent = phone ? devicePixelRatio >= 3 : 'gpu' in navigator;
  return recent ? 'high' : 'mid';
}

function desktopTier(memory: number | undefined): Tier {
  const littleMemory = memory !== undefined && memory <= 4;
  return littleMemory || navigator.hardwareConcurrency <= 4 ? 'mid' : 'high';
}

function maxPixelRatio(tier: Tier, touch: boolean, phone: boolean) {
  if (touch) return tier === 'low' ? 1.5 : phone ? 2 : 1.6;
  return tier === 'high' ? 1.6 : 1.3;
}
