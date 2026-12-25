import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';

export const CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.27, pos: [-2.35, -1.5, 1.3], look: [-0.45, 6.4, 1.78], fov: 43 },
  { t: 0.47, pos: [-2, 0.72, 0.74], look: [-0.5, 5.2, 1], fov: 40 },
  { t: 0.61, pos: [0.42, 0.52, 0.62], look: [-0.1, 5.3, 1.32], fov: 40 },
  { t: 0.79, pos: [2.95, 0.55, 1.05], look: [0.42, 5.5, 0.98], fov: 41 },
  { t: 0.9, pos: [3.75, -0.75, 1.45], look: [1.15, 5.8, 1.12], fov: 42 },
  DEPARTURE,
];

/** On an upright screen the whole car only fits from further away. */
export const UPRIGHT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.24, pos: [-3.1, -3.4, 1.5], look: [-0.1, 5.9, 1.7], fov: 40 },
  { t: 0.47, pos: [-2.5, -1.35, 0.95], look: [0.02, 5.4, 0.95], fov: 39 },
  { t: 0.61, pos: [0.25, -1.35, 0.72], look: [0, 5.4, 1.42], fov: 36 },
  { t: 0.79, pos: [2.7, -1.45, 1.1], look: [0, 5.45, 0.95], fov: 39 },
  { t: 0.9, pos: [3.6, -2, 1.45], look: [0.7, 5.7, 1.1], fov: 41 },
  DEPARTURE,
];
