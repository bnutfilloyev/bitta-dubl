import { ARRIVAL } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';
import { sinceStrike } from './cues';

/** The chairs stand on an arc and face a point in front of it. In metres and degrees. */
const ARC = { centerY: 1.5, radius: 5.2, firstAngle: 166, step: 19 };
const FACED_Y = -4;
const CHAIR_SPACING = 1.72;

interface RowKey {
  t: number;
  /** the chair in the middle of the frame, 0..8, also between two of them */
  chair: number;
  /** from the row to the camera, in metres */
  distance?: number;
  /** how many chairs the camera stays behind, so that the row runs into the depth */
  behind?: number;
  height?: number;
  lookHeight?: number;
}

/** A dolly along the row, in Blender axes. */
function alongRow({
  t,
  chair,
  distance = 3.2,
  behind = 0.35,
  height = 1.3,
  lookHeight = 1.3,
}: RowKey): CameraKey {
  const angle = ((ARC.firstAngle - ARC.step * (chair - behind)) * Math.PI) / 180;
  const x = ARC.radius * Math.cos(angle);
  const y = ARC.centerY + ARC.radius * Math.sin(angle);
  const toFront = Math.hypot(x, y - FACED_Y);
  const [frontX, frontY] = [-x / toFront, (FACED_Y - y) / toFront];
  const ahead = behind * CHAIR_SPACING;
  return {
    t,
    pos: [x + frontX * distance, y + frontY * distance, height],
    look: [x - frontY * ahead, y + frontX * ahead, lookHeight],
    fov: 46,
  };
}

/**
 * The camera trails the lamps by one chair: a lamp strikes at the right of the frame, and its
 * chair stays clear of the caption until the next one gets its light.
 */
export const CAMERA: CameraKey[] = [
  ARRIVAL,
  alongRow({ t: 0.145, chair: -0.15, distance: 3.45 }),
  alongRow({ t: 0.2, chair: 0.25 }),
  alongRow({ t: 0.25, chair: 0.85 }),
  alongRow({ t: 0.32, chair: 2.04 }),
  alongRow({ t: 0.45, chair: 4.28 }),
  alongRow({ t: 0.56, chair: 6.18, distance: 3.25 }),
  alongRow({ t: 0.612, chair: 7.05, distance: 3.4, behind: 0.3, lookHeight: 1.34 }),
  alongRow({ t: 0.65, chair: 7.5, distance: 3.45, behind: 0.2, height: 1.32, lookHeight: 1.36 }),
  { t: 0.695, pos: [2.05, -1.75, 1.7], look: [1.9, 4.4, 1.26], fov: 46 },
  { t: 0.742, pos: [0.5, -4.5, 2.1], look: [0.2, 4.4, 1.06], fov: 46.5 },
  { t: 0.785, pos: [0.02, -5.05, 2.32], look: [0, 4.4, 0.98], fov: 46.5 },
  { t: 0.85, pos: [-0.1, -5.22, 2.48], look: [-0.02, 4.4, 0.94], fov: 46.5 },
  { t: 0.915, pos: [0.7, -5.3, 3.15], look: [-0.05, 3.0, 0.42], fov: 46 },
  { t: 1, pos: [1.7, -4.95, 2.98], look: [0.3, 3.0, 0.5], fov: 45 },
];

/** The chair that an upright screen shows: it gets there half an interval after the strike. */
const newestChair = (t: number) => sinceStrike(0, t) - 0.52;

/**
 * An upright screen shows one chair at a time, in the middle. The whole row does not fit, so the
 * group picture is a slow pan along it.
 */
export const UPRIGHT_CAMERA: CameraKey[] = [
  { t: 0, pos: [-7.0, -4.4, 2.2], look: [-2.9, 4.6, 1.4], fov: 40 },
  alongRow({ t: 0.145, chair: -0.12, distance: 3.4, behind: 0.22 }),
  alongRow({ t: 0.2, chair: 0.42, distance: 3.25, behind: 0.22 }),
  ...[0.27, 0.4, 0.55].map((t) =>
    alongRow({ t, chair: newestChair(t), distance: 3.25, behind: 0.22 }),
  ),
  alongRow({
    t: 0.61,
    chair: newestChair(0.61),
    distance: 3.4,
    behind: 0.15,
    lookHeight: 1.34,
  }),
  alongRow({ t: 0.65, chair: 8.05, distance: 3.45, behind: 0.05, height: 1.32, lookHeight: 1.36 }),
  { t: 0.7, pos: [2.35, -1.25, 1.62], look: [3.3, 4.4, 1.12], fov: 46 },
  { t: 0.735, pos: [1.1, -1.35, 1.72], look: [1.35, 4.4, 1.1], fov: 46 },
  { t: 0.785, pos: [-1.1, -1.35, 1.8], look: [-1.55, 4.4, 1.1], fov: 46 },
  { t: 0.83, pos: [-2.2, -1.7, 1.95], look: [-3.9, 4.0, 1.05], fov: 46 },
  { t: 0.875, pos: [-1.1, -4.9, 2.6], look: [-0.9, 3.6, 0.75], fov: 46 },
  { t: 0.92, pos: [0.3, -5.6, 3.3], look: [-0.15, 2.2, 0.45], fov: 46 },
  { t: 1, pos: [1.2, -5.2, 3.1], look: [0.1, 2.4, 0.5], fov: 45 },
];
