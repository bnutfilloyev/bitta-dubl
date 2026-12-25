import type { Vec3 } from '../../../engine/types';
import type { Drawing } from './drawing';
import { arc, chalkLine } from './line-art';
import { metres } from './painting';

const RADIUS = metres(75);
/** How far from its middle the planet hides a ring, in pixels: a little less than its radius. */
const HIDDEN_WIDTH = 68;

/** How far the rings lean to the side, in radians, and how far they open towards the viewer. */
const LEAN = 0.41;
const OPENING = { sin: 0.25, cos: 0.968 };

/** The rings lie along the first two directions and the axis stands on them. */
const ACROSS = [Math.cos(LEAN), Math.sin(LEAN), 0];
const AWAY = [-Math.sin(LEAN) * OPENING.sin, Math.cos(LEAN) * OPENING.sin, -OPENING.cos];
const AXIS = [-Math.sin(LEAN) * OPENING.cos, Math.cos(LEAN) * OPENING.cos, OPENING.sin];

/** A point at an angle around the axis. `height` is above the plane of the rings. */
function around(radius: number, angle: number, height = 0): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const along = (i: number) => radius * (cos * ACROSS[i] + sin * AWAY[i]) + height * AXIS[i];
  return [along(0), along(1), along(2)];
}

/**
 * Radii in pixels of the painting. `overlap` is how far the front of a ring reaches round the
 * planet, 1 = as far as it is seen.
 */
const RINGS = [
  { radius: 133, overlap: 0.99, weight: 1 },
  { radius: 104, overlap: 0.82, weight: 1 },
  { radius: 119, overlap: 0.9, weight: 0.6 },
];

/** Heights of the bands on the planet, in radii. */
const BANDS = [-0.72, -0.42, 0.3, 0.56, 0.8];

export const drawSaturn = (): Drawing => ({
  center: [509, 105],
  tilt: 0,
  isYellow: true,
  lines: [outline(), ...RINGS.flatMap(ring), ...BANDS.flatMap(band)],
  smears: [
    [400, 155, 618, 58, 42],
    [509, 105, 510, 105, 84],
  ],
});

const outline = () =>
  chalkLine(
    arc(48, (angle) => [RADIUS * Math.cos(angle), RADIUS * Math.sin(angle), 0]),
    { isYellow: true },
  );

/** The painting leaves out what the planet hides. In the air that piece is there as well. */
function ring({ radius, overlap, weight }: (typeof RINGS)[number]) {
  const at = (angle: number) => around(metres(radius), angle);
  const hiddenFrom = Math.PI / 2 - Math.acos(HIDDEN_WIDTH / radius);
  const visibleBeyond = hiddenFrom * overlap + 0.05;
  return [
    chalkLine(arc(44, at, Math.PI - visibleBeyond, Math.PI * 2 + visibleBeyond), { weight }),
    chalkLine(arc(16, at, hiddenFrom, Math.PI - hiddenFrom), { isAdded: true, weight: 0.7 }),
  ];
}

function band(height: number) {
  const radius = RADIUS * Math.sqrt(1 - height * height);
  const at = (angle: number) => around(radius, angle, height * RADIUS);
  return [
    chalkLine(arc(20, at, Math.PI, Math.PI * 2), { isYellow: true, weight: 0.7 }),
    chalkLine(arc(20, at, 0, Math.PI), { isYellow: true, isAdded: true, weight: 0.5 }),
  ];
}
