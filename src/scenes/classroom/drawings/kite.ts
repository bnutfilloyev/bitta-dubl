import type { Drawing } from './drawing';
import { curve, hatch, linesOf, PARTS, polyline, straight } from './line-art';
import { drawingSpace, type Pixel } from './painting';

const CENTER: Pixel = [1283, 275];
const place = drawingSpace(CENTER);

/** The wind presses the side corners back. */
const SIDES_BACK = -0.09;
const TOP = place(1312, 209);
const LEFT = place(1225, 241, SIDES_BACK);
const BOTTOM = place(1229, 354);
const RIGHT = place(1340, 295, SIDES_BACK);
const CROSSING = place(1279, 266);

const TAIL = { part: PARTS.KITE_TAIL };
const BOW = { ...TAIL, isYellow: true };
const TAIL_STROKES = [
  curve(
    [
      1229, 354, 1216, 372, 1205, 393, 1195, 404, 1180, 412, 1160, 416, 1145, 416, 1128, 421, 1113,
      434, 1106, 448, 1100, 460,
    ],
    TAIL,
  ),
  straight([1216, 372, 1204, 350, 1192, 371, 1216, 372], BOW),
  straight([1216, 372, 1243, 374, 1229, 395, 1216, 372], BOW),
  straight([1181, 411, 1177, 393, 1161, 402, 1181, 411], BOW),
  straight([1181, 411, 1203, 424, 1184, 437, 1181, 411], BOW),
  straight([1129, 421, 1123, 401, 1105, 416, 1129, 421], BOW),
  straight([1129, 421, 1149, 440, 1133, 447, 1129, 421], BOW),
  straight([1099, 462, 1084, 449, 1077, 471, 1099, 462], BOW),
];

const SHADING = [
  { corners: [LEFT, TOP, CROSSING], angle: 0.5 },
  { corners: [TOP, RIGHT, CROSSING], angle: 1.2 },
  { corners: [RIGHT, BOTTOM, CROSSING], angle: 0.7 },
];

export const drawKite = (): Drawing => ({
  center: CENTER,
  tilt: 0,
  isYellow: true,
  lines: [
    ...polyline([TOP, LEFT, BOTTOM, RIGHT, TOP]),
    ...polyline([TOP, BOTTOM]),
    ...polyline([LEFT, RIGHT]),
    ...linesOf(TAIL_STROKES, place),
    ...SHADING.flatMap(({ corners, angle }) =>
      hatch({ corners, angle, spacing: 0.024, style: { isYellow: true, weight: 0.75 } }),
    ),
  ],
  smears: [
    [1280, 265, 1250, 320, 76],
    [1226, 364, 1180, 412, 36],
    [1180, 412, 1086, 460, 36],
  ],
});
