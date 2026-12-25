import type { Vec3 } from '../../../engine/types';

/** A place on the chalk painting of the blackboard, in its own pixels. */
export type Pixel = [x: number, y: number];

export const PAINTING_SIZE = { width: 2172, height: 724 };

/** in metres */
const BOARD = { width: 6.6, top: 3.25 };
const METRES_PER_PIXEL = BOARD.width / PAINTING_SIZE.width;

/** Metres into the set, a little less than the board itself. */
const IN_FRONT_OF_BOARD = 10.382;

/** Where a pixel of the painting is in the room, in Blender axes. */
export const onBoard = ([x, y]: Pixel): Vec3 => [
  (x / PAINTING_SIZE.width - 0.5) * BOARD.width,
  IN_FRONT_OF_BOARD,
  BOARD.top - y * METRES_PER_PIXEL,
];

/** Puts a pixel of the painting into the space of a drawing. */
export type Place = (x: number, y: number, depth?: number) => Vec3;

/**
 * The space of a drawing in metres: its centre is the origin, x is its heading, y is up and z
 * comes towards the viewer. `tilt` is how far the heading points up on the board, in radians.
 */
export function drawingSpace([centerX, centerY]: Pixel, tilt = 0): Place {
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return (x, y, depth = 0) => {
    const right = (x - centerX) * METRES_PER_PIXEL;
    const up = -(y - centerY) * METRES_PER_PIXEL;
    return [right * cos + up * sin, -right * sin + up * cos, depth];
  };
}

/** A length on the painting in metres. */
export const metres = (pixels: number) => pixels * METRES_PER_PIXEL;
