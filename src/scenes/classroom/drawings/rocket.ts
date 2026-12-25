import type { Vec3 } from '../../../engine/types';
import type { Drawing } from './drawing';
import { arc, chalkLine, curve, hatch, linesOf, PARTS, straight } from './line-art';
import { drawingSpace, type Pixel } from './painting';

const CENTER: Pixel = [259, 160];
const TILT = Math.PI / 4;
const FLAME = { isYellow: true, part: PARTS.FLAME };

const HULL_EDGE = curve([
  152, 207, 163, 185, 180, 160, 200, 138, 225, 115, 255, 97, 285, 84, 315, 75, 348, 72,
]);
const TAIL_EDGE = straight([174, 252, 196, 272, 222, 262]);
const STROKES = [
  HULL_EDGE,
  curve([
    348, 72, 346, 95, 338, 120, 328, 142, 312, 170, 292, 197, 268, 222, 245, 240, 225, 254, 212,
    260,
  ]),
  straight([281, 93, 305, 116, 328, 142]),
  curve(
    [
      288, 160, 284, 146, 273, 135, 259, 131, 245, 135, 234, 146, 230, 160, 234, 174, 245, 185, 259,
      189, 273, 185, 284, 174, 288, 160,
    ],
    { isYellow: true },
  ),
  straight([158, 198, 190, 217]),
  straight([152, 212, 180, 227]),
  straight([203, 228, 225, 254]),
  straight([192, 238, 212, 262]),
  straight([153, 215, 143, 225, 166, 245]),
  TAIL_EDGE,
  curve([218, 198, 206, 205, 185, 223, 170, 240, 163, 254, 177, 241, 196, 222, 218, 198]),
  curve([188, 150, 165, 149, 140, 155, 115, 170, 98, 190, 76, 221]),
  curve([76, 221, 100, 207, 130, 200, 154, 199]),
  curve([265, 229, 272, 248, 270, 270, 255, 296, 235, 315, 207, 332]),
  curve([207, 332, 218, 310, 224, 290, 222, 262]),
  straight(
    [
      158, 237, 130, 245, 110, 255, 93, 273, 122, 266, 105, 282, 85, 300, 106, 296, 85, 325, 62,
      362, 100, 340, 142, 318, 131, 335, 160, 315, 178, 292, 186, 268,
    ],
    FLAME,
  ),
  curve([166, 250, 140, 278, 115, 306, 84, 344], FLAME),
  curve([176, 262, 150, 288, 122, 312, 96, 334], FLAME),
];

const place = drawingSpace(CENTER, TILT);

/** Loose shading on the nose and on both fins. */
const SHADING = [
  { corners: [place(285, 90), place(343, 77), place(326, 134)], angle: 1.1, spacing: 0.022 },
  {
    corners: [place(182, 156), place(140, 162), place(90, 208), place(130, 194), place(158, 190)],
    angle: 0.35,
    spacing: 0.024,
  },
  {
    corners: [place(262, 236), place(266, 262), place(240, 304), place(222, 312), place(226, 270)],
    angle: 1.3,
    spacing: 0.024,
  },
];

/** Points of the hull's edge that carry a hoop, from the tail to the nose. */
const WHITE_HOOPS = [3, 10, 20];
const YELLOW_HOOP = 25;

export const drawRocket = (): Drawing => ({
  center: CENTER,
  tilt: TILT,
  isYellow: true,
  lines: [...linesOf(STROKES, place), ...roundHull(), ...SHADING.flatMap(hatch)],
  smears: [[85, 340, 330, 95, 97]],
});

/** What makes the flat hull round: its edges once more in front and behind, and hoops. */
function roundHull() {
  const edges = linesOf([HULL_EDGE, TAIL_EDGE], place);
  const turned = [1, -1].flatMap((side) =>
    edges.map(({ points }) =>
      chalkLine(
        points.map(([x, y]): Vec3 => [x, 0, y * side]),
        { isAdded: true, weight: 0.8 },
      ),
    ),
  );
  const hoops = [...WHITE_HOOPS, YELLOW_HOOP].map((point) => {
    const [x, radius] = edges[0].points[point];
    return chalkLine(
      arc(28, (angle) => [x, radius * Math.cos(angle), radius * Math.sin(angle)]),
      { isAdded: true, weight: 0.7, isYellow: point === YELLOW_HOOP },
    );
  });
  return [...turned, ...hoops];
}
