import * as THREE from 'three';

/** Material settings for everything that only adds light to the picture. */
export const ADDITIVE = {
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
} as const;

/**
 * Material settings for things that glow and also cover what is behind them. The shader has to
 * multiply its colour with alpha.
 */
export const PREMULTIPLIED = {
  transparent: true,
  depthWrite: false,
  premultipliedAlpha: true,
} as const;
