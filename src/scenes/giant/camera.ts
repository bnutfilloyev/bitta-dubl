import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';

/** Width / height of the screen below which UPRIGHT_CAMERA is used and the foreground is shown. */
export const UPRIGHT_BELOW = 0.8;

export const isUpright = () => innerWidth < innerHeight * UPRIGHT_BELOW;

/** The giant stands right of the caption while he rises and left of it while he leans. */
export const CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.22, pos: [-3.4, -2.7, 1.35], look: [-0.7, 7.6, 1.75], fov: 41.5 },
  { t: 0.45, pos: [-1.4, -0.5, 0.66], look: [-0.45, 8.4, 2.3], fov: 42 },
  { t: 0.6, pos: [-1.05, -0.05, 0.54], look: [-0.1, 7.9, 2.15], fov: 42.5 },
  { t: 0.74, pos: [-0.8, 0, 0.52], look: [0.98, 7.4, 2.2], fov: 42 },
  { t: 0.855, pos: [-0.25, -0.25, 0.66], look: [1.6, 8, 2.05], fov: 43 },
  DEPARTURE,
];

/** The same move, but he stays in the middle of the narrow picture. */
export const UPRIGHT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.22, pos: [-3.4, -2.7, 1.35], look: [-0.2, 7.6, 1.75], fov: 41.5 },
  { t: 0.45, pos: [-1.4, -0.5, 0.66], look: [0.45, 8.4, 2.3], fov: 42 },
  { t: 0.6, pos: [-1.05, -0.05, 0.54], look: [0.65, 7.9, 2.15], fov: 42.5 },
  { t: 0.74, pos: [-0.8, 0, 0.52], look: [0.35, 7.4, 2.2], fov: 42 },
  { t: 0.855, pos: [-0.25, -0.25, 0.66], look: [1, 8, 2.05], fov: 43 },
  DEPARTURE,
];
