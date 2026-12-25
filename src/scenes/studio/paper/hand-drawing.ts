type Point = [x: number, y: number];
type Curve = [control1X: number, control1Y: number, control2X: number, control2Y: number, ...Point];

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where a line of handwriting goes, in pixels. `size` is about the height of a letter. */
interface WritingLine {
  x: number;
  baseline: number;
  width: number;
  size: number;
}

/** Draws inside a box, in shares of its size, with a hand that shakes a little. */
class Pencil {
  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly box: Box,
    private readonly random: () => number,
  ) {}

  line(...points: Point[]) {
    const { context, box, random } = this;
    context.beginPath();
    for (const point of points) {
      const [x, y] = this.place(point);
      const shakenX = x + (random() - 0.5) * box.width * 0.012;
      const shakenY = y + (random() - 0.5) * box.height * 0.015;
      // the first lineTo of a path only puts the pen down
      context.lineTo(shakenX, shakenY);
    }
    context.stroke();
  }

  circle(center: Point, radius: number) {
    const { context, box, random } = this;
    const [x, y] = this.place(center);
    const size = radius * box.height;
    context.beginPath();
    context.ellipse(x, y, size, size, 0, random(), 6.6);
    context.stroke();
  }

  curve(start: Point, ...curves: Curve[]) {
    const { context } = this;
    context.beginPath();
    context.moveTo(...this.place(start));
    for (const [x1, y1, x2, y2, x, y] of curves) {
      context.bezierCurveTo(
        ...this.place([x1, y1]),
        ...this.place([x2, y2]),
        ...this.place([x, y]),
      );
    }
    context.stroke();
  }

  private place([x, y]: Point): Point {
    const { box } = this;
    return [box.x + x * box.width, box.y + y * box.height];
  }
}

const SKETCHES: ((pencil: Pencil) => void)[] = [
  function sunOverHills(pencil) {
    pencil.line([0, 0.66], [0.3, 0.6], [0.55, 0.68], [1, 0.62]);
    pencil.circle([0.68, 0.38], 0.14);
    pencil.line([0.1, 0.8], [0.5, 0.77]);
  },
  function stairs(pencil) {
    pencil.line(
      [0.08, 0.92],
      [0.25, 0.92],
      [0.25, 0.76],
      [0.42, 0.76],
      [0.42, 0.6],
      [0.59, 0.6],
      [0.59, 0.44],
      [0.76, 0.44],
      [0.76, 0.28],
      [0.95, 0.28],
    );
  },
  function openDoor(pencil) {
    pencil.line([0.36, 0.9], [0.36, 0.2], [0.64, 0.2], [0.64, 0.9]);
    pencil.line([0.36, 0.2], [0.52, 0.3], [0.52, 1], [0.36, 0.9]);
    pencil.line([0, 0.9], [1, 0.9]);
  },
  function flame(pencil) {
    pencil.curve(
      [0.5, 0.12],
      [0.75, 0.45, 0.7, 0.85, 0.5, 0.88],
      [0.3, 0.85, 0.3, 0.55, 0.5, 0.12],
    );
    pencil.line([0.5, 0.5], [0.56, 0.68], [0.5, 0.82], [0.45, 0.68], [0.5, 0.5]);
  },
  function bareTree(pencil) {
    pencil.line([0.5, 0.9], [0.5, 0.45], [0.35, 0.22]);
    pencil.line([0.5, 0.55], [0.66, 0.25]);
    pencil.line([0.5, 0.45], [0.52, 0.15]);
    pencil.line([0.1, 0.9], [0.92, 0.9]);
  },
  function road(pencil) {
    pencil.line([0.42, 0.45], [0.05, 1]);
    pencil.line([0.58, 0.45], [0.95, 1]);
    pencil.line([0, 0.45], [1, 0.45]);
    pencil.line([0.5, 0.95], [0.5, 0.8]);
    pencil.line([0.5, 0.7], [0.5, 0.6]);
  },
];

/** One of six storyboard pictures, with a few strokes of shading. */
export function drawSketch(
  context: CanvasRenderingContext2D,
  index: number,
  box: Box,
  random: () => number,
) {
  const pencil = new Pencil(context, box, random);
  SKETCHES[index % SKETCHES.length](pencil);
  context.save();
  context.globalAlpha *= 0.5;
  for (let i = 0; i < 7; i++) {
    const x = 0.04 + random() * 0.8;
    const y = 0.1 + random() * 0.7;
    pencil.line([x, y], [x + 0.1, y - 0.12]);
  }
  context.restore();
}

/** Looks like handwriting and says nothing. */
export function scribble(
  context: CanvasRenderingContext2D,
  line: WritingLine,
  random: () => number,
) {
  const { baseline, size } = line;
  const end = line.x + line.width;
  let { x } = line;
  while (x < end) {
    const letters = 2 + Math.floor(random() * 7);
    context.beginPath();
    context.moveTo(x, baseline);
    for (let i = 0; i < letters && x < end; i++) {
      const rise = size * letterRise(random);
      const step = size * (0.42 + random() * 0.4);
      context.bezierCurveTo(
        x + step * 0.5,
        baseline - rise,
        x + step * 0.9,
        baseline - rise * 0.9,
        x + step * 0.55,
        baseline - size * 0.1,
      );
      const tail = size * 0.22 * random();
      context.quadraticCurveTo(x + step * 0.8, baseline + size * 0.12, x + step, baseline - tail);
      x += step;
    }
    context.stroke();
    x += size * (0.55 + random() * 0.5);
  }
}

/** Most letters are low, some reach up and a few hang below the line. */
function letterRise(random: () => number) {
  if (random() < 0.22) return 1.9;
  return random() < 0.12 ? -1.1 : 0.85;
}
