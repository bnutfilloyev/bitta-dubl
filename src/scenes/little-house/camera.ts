import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';

export const CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.22, pos: [-2.5, 1.6, 1.72], look: [0.12, 7.4, 1.32], fov: 41 },
  { t: 0.42, pos: [-1, 4.15, 1.48], look: [-0.18, 7.3, 1.17], fov: 38 },
  { t: 0.6, pos: [1.18, 4.2, 1.42], look: [-0.16, 7.3, 1.16], fov: 36 },
  { t: 0.75, pos: [2, 4.72, 1.38], look: [0.8, 7.3, 1.17], fov: 36 },
  { t: 0.88, pos: [2.4, 4.78, 1.42], look: [0.9, 7.3, 1.15], fov: 36 },
  { t: 0.95, pos: [4.15, 1.25, 2.1], look: [1.15, 7.2, 0.84], fov: 42 },
  DEPARTURE,
];

/** The same move. On an upright screen the captions are below, so the house goes to the middle. */
export const UPRIGHT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.22, pos: [-2.5, 1.6, 1.72], look: [0.12, 7.4, 1.32], fov: 41 },
  { t: 0.42, pos: [-1, 4.15, 1.48], look: [0.12, 7.3, 1.17], fov: 38 },
  { t: 0.6, pos: [1.18, 4.2, 1.42], look: [0.45, 7.3, 1.16], fov: 36 },
  { t: 0.75, pos: [2, 4.72, 1.38], look: [0.6, 7.3, 1.17], fov: 36 },
  { t: 0.88, pos: [2.4, 4.78, 1.42], look: [0.58, 7.3, 1.15], fov: 36 },
  { t: 0.95, pos: [4.15, 1.25, 2.1], look: [0.6, 7.2, 1], fov: 42 },
  DEPARTURE,
];
