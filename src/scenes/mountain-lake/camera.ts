import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';

export const CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.27, pos: [-3.0, -2.2, 2.05], look: [0.05, 7.0, 2.05], fov: 42 },
  { t: 0.52, pos: [-0.95, 1.0, 1.86], look: [-0.3, 7.0, 2.0], fov: 39 },
  { t: 0.775, pos: [0.05, 1.85, 1.72], look: [0.3, 6.9, 2.06], fov: 38 },
  { t: 0.9, pos: [3.3, -0.9, 1.8], look: [3.9, 6.6, 2.15], fov: 42 },
  DEPARTURE,
];

/** An upright screen shows only the middle of the frame, so the tree and the scarf go there. */
export const UPRIGHT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.27, pos: [-2.1, -1.4, 1.95], look: [0.42, 7.0, 1.9], fov: 40 },
  { t: 0.52, pos: [-0.95, 0.7, 1.86], look: [0.16, 7.0, 1.95], fov: 38 },
  { t: 0.775, pos: [-0.1, 1.3, 1.76], look: [0.42, 6.9, 1.95], fov: 38 },
  { t: 0.9, pos: [3.3, -0.9, 1.8], look: [3.7, 6.6, 2.15], fov: 42 },
  DEPARTURE,
];
