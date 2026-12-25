import { ARRIVAL, DEPARTURE } from '../../engine/ring';
import type { CameraKey } from '../../engine/types';

/** An upright screen shows only the middle of the frame, so the tube that strikes goes there. */
export const UPRIGHT_CAMERA: CameraKey[] = [
  ARRIVAL,
  { t: 0.22, pos: [-2.1, 0.75, 1.72], look: [-0.85, 6.4, 1.2], fov: 37 },
  { t: 0.36, pos: [-1.0, 2.65, 1.52], look: [-0.42, 6.4, 1.12], fov: 36 },
  { t: 0.49, pos: [-0.05, 2.85, 1.48], look: [0.36, 6.4, 1.13], fov: 35 },
  { t: 0.6, pos: [0.8, 3.05, 1.45], look: [1.2, 6.4, 1.16], fov: 35 },
  { t: 0.73, pos: [0.95, 2.85, 1.4], look: [1.34, 6.4, 1.4], fov: 37 },
  { t: 0.87, pos: [1.95, 1.5, 1.58], look: [2.35, 6.4, 1.55], fov: 40 },
  DEPARTURE,
];
