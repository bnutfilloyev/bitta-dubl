import type { ChalkLine } from './line-art';
import type { Pixel } from './painting';

/** A stroke of the sponge over the painting, in its pixels. */
type Smear = [fromX: number, fromY: number, toX: number, toY: number, radius: number];

/** A chalk drawing that can leave the blackboard. */
export interface Drawing {
  /** the painted lines first, in the order in which the chalk goes over them */
  lines: ChalkLine[];
  /** its middle on the painting */
  center: Pixel;
  /** how far its heading points up on the board, in radians */
  tilt: number;
  /** the colour of its light, its trail and most of its dust */
  isYellow: boolean;
  /** together they cover its painting, so that it can be wiped away */
  smears: Smear[];
}
