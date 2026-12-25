import type { Vec3 } from '../../../engine/types';

/** Degrees: forwards, round the upright axis, sideways. Adds to the turn of the bone below. */
export type Turn = [pitch: number, yaw: number, roll: number];

/** Points and directions in Blender axes, relative to the place where the giant stands. */
export interface ArmPose {
  wrist: Vec3;
  /** where the fingers point */
  fingers: Vec3;
  /** where the palm faces */
  palm: Vec3;
  /** the side to which the elbow sticks out */
  elbow: Vec3;
  /** how far the fingers are bent, in degrees */
  curl: number;
}

export interface Pose {
  hip: Turn;
  chest: Turn;
  head: Turn;
  left: ArmPose;
  right: ArmPose;
}

/** Bent over, the way he comes out of the ground. */
export const BORN: Pose = {
  hip: [16, 14, 0],
  chest: [24, 16, 4],
  head: [22, 0, 0],
  left: {
    wrist: [1.55, -1.1, 0.55],
    fingers: [-0.2, -0.85, 0.1],
    palm: [-0.15, -0.25, -0.95],
    elbow: [0.9, 0.5, -0.6],
    curl: 26,
  },
  right: {
    wrist: [-1.95, -0.7, 0.35],
    fingers: [-0.1, -0.55, -0.75],
    palm: [0.45, 0.75, -0.3],
    elbow: [-0.8, 0.7, -0.1],
    curl: 30,
  },
};

/** Upright, the left palm turned to us. */
export const RISEN: Pose = {
  hip: [4, 6, 0],
  chest: [4, 8, 2],
  head: [6, -4, 0],
  left: {
    wrist: [1.75, -1.35, 1.3],
    fingers: [-0.04, -0.36, 0.93],
    palm: [0.26, -0.93, -0.25],
    elbow: [0.9, 0.5, -0.6],
    curl: 14,
  },
  right: {
    wrist: [-1.95, -0.55, 0.62],
    fingers: [-0.1, -0.55, -0.75],
    palm: [0.45, 0.75, -0.3],
    elbow: [-0.8, 0.7, -0.1],
    curl: 18,
  },
};

/** Down on his right hand, the left one open on the sand beside the boy. */
export const LEANING: Pose = {
  hip: [23, -10, 0],
  chest: [27, -21, 5],
  head: [-31, 1, -7],
  left: {
    wrist: [-0.15, -3.67, 0.33],
    fingers: [-0.88, -0.46, -0.05],
    palm: [-0.1, -0.42, 0.9],
    elbow: [1, 0.1, 0.35],
    curl: -4,
  },
  right: {
    wrist: [-2, -0.95, 0.3],
    fingers: [-0.45, -0.8, -0.1],
    palm: [0.1, 0, -1],
    elbow: [-0.8, 0.3, 0.4],
    curl: 6,
  },
};

/** Half way down the left hand is edge-on with the thumb up, so that the forearm turns with it. */
export const HAND_EDGE_ON: Pick<ArmPose, 'fingers' | 'palm'> = {
  fingers: [-0.52, -0.84, 0.02],
  palm: [-0.86, 0.46, 0.05],
};
