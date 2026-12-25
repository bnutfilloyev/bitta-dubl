import { lerp } from '../../../engine/math';
import type { Vec3 } from '../../../engine/types';
import { hermite } from '../curves';
import type { Place } from './painting';

/** Parts of a drawing that move by themselves in the air, as chalk-lines.vert.glsl knows them. */
export const PARTS = {
  BODY: 0,
  NEAR_WING: 1,
  FAR_WING: 2,
  KITE_TAIL: 3,
  FLAME: 4,
  WHEEL: 5,
  PEDALS: 6,
};

/** in metres */
const POINT_SPACING = 0.035;
const OVERSHOOT = 0.006;
/** points on a curve from one traced point to the next */
const CURVE_STEPS = 4;

export interface ChalkLine {
  /** in the space of the drawing */
  points: Vec3[];
  isYellow: boolean;
  /** one of PARTS */
  part: number;
  /** the axle of a wheel or the hinge of a wing */
  joint: [x: number, y: number];
  /** Not on the painting. It appears when the drawing leaves the board and becomes solid. */
  isAdded: boolean;
  /** width, 1 = like the strokes of the painting */
  weight: number;
}

export type LineStyle = Partial<Omit<ChalkLine, 'points'>>;

export const chalkLine = (points: Vec3[], style?: LineStyle): ChalkLine => ({
  points,
  isYellow: false,
  part: PARTS.BODY,
  joint: [0, 0],
  isAdded: false,
  weight: 1,
  ...style,
});

/** A stroke that was traced over the painting: x, y, x, y and so on, in its pixels. */
export interface Stroke {
  pixels: number[];
  isCurve: boolean;
  style?: LineStyle;
}

export const curve = (pixels: number[], style?: LineStyle): Stroke => ({
  pixels,
  isCurve: true,
  style,
});

/** Straight lines from point to point. */
export const straight = (pixels: number[], style?: LineStyle): Stroke => ({
  pixels,
  isCurve: false,
  style,
});

export const linesOf = (strokes: Stroke[], place: Place) =>
  strokes.flatMap(({ pixels, isCurve, style }) => {
    const points = pairs(pixels).map(([x, y]) => place(x, y));
    return isCurve ? [chalkLine(smoothCurve(points), style)] : polyline(points, style);
  });

const pairs = (values: number[]) =>
  Array.from({ length: values.length / 2 }, (_, i) => [values[i * 2], values[i * 2 + 1]]);

/** One line for each side. They cross at the corners a little, as lines drawn by hand do. */
export const polyline = (corners: Vec3[], style?: LineStyle) =>
  corners
    .slice(1)
    .map((corner, i) => chalkLine(straightPoints(corners[i], corner, OVERSHOOT), style));

/** A straight line has points on its way too, because the shader bends the parts that move. */
export function straightPoints(from: Vec3, to: Vec3, overshoot = 0): Vec3[] {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const steps = Math.max(2, Math.round(length / POINT_SPACING));
  const beyond = overshoot / Math.max(length, 1e-4);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = lerp(-beyond, 1 + beyond, i / steps);
    return [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
  });
}

/** A Catmull-Rom curve through all points. */
function smoothCurve(points: Vec3[]) {
  const last = points.length - 1;
  const curved = points.slice(0, last).flatMap((from, i) => {
    const before = points[Math.max(i - 1, 0)];
    const to = points[i + 1];
    const after = points[Math.min(i + 2, last)];
    return Array.from({ length: CURVE_STEPS }, (_, step): Vec3 => {
      const at = (axis: 0 | 1 | 2) => {
        const leaving = (to[axis] - before[axis]) / 2;
        const arriving = (after[axis] - from[axis]) / 2;
        return hermite(from[axis], to[axis], leaving, arriving, step / CURVE_STEPS);
      };
      return [at(0), at(1), at(2)];
    });
  });
  return [...curved, points[last]];
}

/** Points of an arc, a full circle if left out. `at` turns an angle into a place. */
export const arc = (
  segments: number,
  at: (angle: number) => Vec3,
  start = 0,
  end = Math.PI * 2,
): Vec3[] => Array.from({ length: segments + 1 }, (_, i) => at(lerp(start, end, i / segments)));

interface Hatching {
  corners: Vec3[];
  /** direction of the strokes, in radians */
  angle: number;
  /** in metres */
  spacing: number;
  style?: LineStyle;
}

/** Fills a polygon with loose strokes that stop short of its outline. */
export function hatch({ corners, angle, spacing, style }: Hatching) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // turned so that the strokes lie level
  const turned = corners.map(([x, y, z]): Vec3 => [x * cos + y * sin, -x * sin + y * cos, z]);
  const heights = turned.map(([, y]) => y);
  const top = Math.max(...heights);

  const lines: ChalkLine[] = [];
  for (let y = Math.min(...heights) + spacing * 0.6; y < top; y += spacing) {
    const turnBack = ([x, z]: number[]): Vec3 => [x * cos - y * sin, x * sin + y * cos, z];
    const [left, right] = outlineAt(turned, y);
    const gap = (right[0] - left[0]) * 0.09;
    if (gap <= 0.003) continue;
    const points = straightPoints(
      turnBack([left[0] + gap, left[1]]),
      turnBack([right[0] - gap, right[1]]),
    );
    lines.push(chalkLine(points, { weight: 0.5, ...style }));
  }
  return lines;
}

/** Where a level line crosses the outline of a polygon: x and z, from left to right. */
function outlineAt(corners: Vec3[], y: number) {
  const crossings: number[][] = [];
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % corners.length];
    if ((from[1] - y) * (to[1] - y) >= 0) return;
    const t = (y - from[1]) / (to[1] - from[1]);
    crossings.push([lerp(from[0], to[0], t), lerp(from[2], to[2], t)]);
  });
  return crossings.sort((a, b) => a[0] - b[0]);
}
