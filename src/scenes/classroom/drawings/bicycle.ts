import { smoothstep } from '../../../engine/math';
import type { Vec3 } from '../../../engine/types';
import type { Drawing } from './drawing';
import {
  arc,
  chalkLine,
  curve,
  linesOf,
  PARTS,
  straight,
  straightPoints,
  type LineStyle,
  type Stroke,
} from './line-art';
import { drawingSpace, metres, type Pixel } from './painting';

const CENTER: Pixel = [350, 555];
const place = drawingSpace(CENTER);

const FRAME = [
  straight([228, 591, 327, 593], { isYellow: true }),
  straight([228, 589, 300, 509], { isYellow: true }),
  straight([299, 505, 331, 585], { isYellow: true }),
  straight([301, 511, 421, 491], { isYellow: true }),
  straight([347, 582, 425, 500], { isYellow: true }),
  straight([419, 480, 471, 589], { isYellow: true }),
  straight([245, 583, 330, 575]),
  curve([262, 479, 275, 474, 300, 472, 316, 474, 318, 479, 300, 482, 283, 488, 268, 487, 262, 479]),
  straight([293, 488, 299, 503]),
];
const NEAR_HANDLE = curve([
  352, 431, 384, 428, 405, 434, 418, 447, 418, 456, 407, 457, 412, 470, 418, 480,
]);
const FAR_HANDLE = curve([365, 457, 385, 450, 400, 450, 407, 457]);

const WHEELS: Pixel[] = [
  [226, 591],
  [471, 589],
];
const SPOKES = 14;
const CRANK: Pixel = [335, 593];

export const drawBicycle = (): Drawing => ({
  center: CENTER,
  tilt: 0,
  isYellow: false,
  lines: [
    ...linesOf(FRAME, place),
    ...handle(NEAR_HANDLE, 0.2, 0.75),
    ...handle(FAR_HANDLE, -0.2, 1),
    ...WHEELS.flatMap(wheel),
    ...pedals(),
    handlebar(),
  ],
  smears: [
    [226, 588, 227, 588, 90],
    [471, 588, 472, 588, 90],
    [285, 482, 345, 612, 48],
    [360, 440, 440, 500, 48],
    [330, 540, 420, 530, 52],
  ],
});

/**
 * Starts at the grip, `reach` metres in front of the frame, and bends back to the middle. It gets
 * there after `bendEnds`, a share of its length.
 */
const handle = (stroke: Stroke, reach: number, bendEnds: number) =>
  linesOf([stroke], place).map((line) => ({
    ...line,
    points: line.points.map(([x, y], i): Vec3 => {
      const bend = smoothstep(0, bendEnds, i / line.points.length);
      return [x, y, reach * (1 - bend)];
    }),
  }));

/** The piece between both halves, seen from its end on the painting. */
function handlebar() {
  const [x, y] = place(412, 460);
  return chalkLine(straightPoints([x, y, -0.2], [x, y, 0.2]), { isAdded: true });
}

function circle([centerX, centerY]: Pixel, radius: number, depth = 0) {
  const [x, y] = place(centerX, centerY);
  const size = metres(radius);
  return arc(radius > 40 ? 52 : 18, (angle) => [
    x + size * Math.cos(angle),
    y + size * Math.sin(angle),
    depth,
  ]);
}

function wheel(center: Pixel) {
  const [x, y] = place(...center);
  const turning: LineStyle = { part: PARTS.WHEEL, joint: [x, y] };
  const tyreAndHub = [77, 67, 9].map((radius) => chalkLine(circle(center, radius), turning));
  const tyreSides = [0.02, -0.02].map((depth) =>
    chalkLine(circle(center, 72, depth), { ...turning, isAdded: true, weight: 0.6 }),
  );
  const spokes = Array.from({ length: SPOKES }, (_, i) => {
    const angle = (i / SPOKES) * Math.PI * 2;
    const at = (radius: number): Vec3 => [
      x + metres(radius) * Math.cos(angle),
      y + metres(radius) * Math.sin(angle),
      0,
    ];
    return chalkLine(straightPoints(at(14), at(60)), { ...turning, weight: 0.55 });
  });
  return [...tyreAndHub, ...tyreSides, ...spokes];
}

/** The chainring with two cranks. The far one is not on the painting. */
function pedals() {
  const [x, y] = place(...CRANK);
  const turning: LineStyle = { part: PARTS.PEDALS, joint: [x, y] };
  const chainring = [19, 5].map((radius) => chalkLine(circle(CRANK, radius), turning));
  const cranks = [1, -1].flatMap((side) => {
    const at = (right: number, down: number, depth: number): Vec3 => [
      x + metres(right),
      y - metres(down) * side,
      depth * side,
    ];
    const style = { ...turning, isAdded: side < 0 };
    return [
      chalkLine(straightPoints([x, y, 0.03 * side], at(12 * side, 29, 0.04)), style),
      chalkLine(straightPoints(at(12 * side - 11, 32, 0.06), at(12 * side + 12, 32, 0.06)), {
        ...style,
        weight: 1.2,
      }),
    ];
  });
  return [...chainring, ...cranks];
}
