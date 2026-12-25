import * as THREE from 'three';
import { seededRandom } from '../../../engine/random';
import { drawSketch, scribble } from './hand-drawing';

export const COLUMNS = 3;
export const ROWS = 2;
const LINES = 25;

interface PageStyle {
  /** grey level of the paper before it is yellowed */
  paper: number;
  ink: string;
  ruled?: boolean;
  /** six sketches in place of text */
  storyboard?: boolean;
  coffeeRing?: boolean;
}

const PAGES: PageStyle[] = [
  { paper: 222, ink: '#1c2748', ruled: true },
  { paper: 208, ink: '#20242c', storyboard: true },
  { paper: 214, ink: '#24305c', ruled: true, coffeeRing: true },
  { paper: 201, ink: '#1b1d24' },
  { paper: 226, ink: '#2a2a30', ruled: true, storyboard: true },
  { paper: 210, ink: '#1c2748' },
];

/** A canvas for one page, with the origin in its upper left corner. */
interface PageCanvas {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** distance between two lines of text */
  line: number;
  /** a pen stroke one unit wide has the same look at any size of the texture */
  unit: number;
  random: () => number;
}

/** Six pages of the script in one texture, COLUMNS x ROWS. */
export function drawPages(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.lineCap = context.lineJoin = 'round';
  const width = size / COLUMNS;
  const height = size / ROWS;
  const page = {
    context,
    width,
    height,
    line: height / LINES,
    unit: width / 341,
    random: seededRandom(4242),
  };
  PAGES.forEach((style, i) => {
    context.save();
    context.translate((i % COLUMNS) * width, Math.floor(i / COLUMNS) * height);
    context.beginPath();
    context.rect(0, 0, width, height);
    context.clip();
    drawPage(page, style, i);
    context.restore();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function drawPage(page: PageCanvas, style: PageStyle, index: number) {
  drawPaper(page, style.paper);
  drawRules(page, style.ruled);
  page.context.strokeStyle = style.ink;
  page.context.lineWidth = 1.5 * page.unit;
  if (style.storyboard) {
    drawStoryboard(page, index);
  } else {
    writeText(page);
    drawCorrections(page);
  }
  if (style.coffeeRing) drawCoffeeRing(page);
}

function drawPaper({ context, width, height, random }: PageCanvas, tone: number) {
  context.fillStyle = `rgb(${tone},${tone - 8},${tone - 30})`;
  context.fillRect(0, 0, width, height);
  for (let i = 0; i < 260; i++) {
    context.fillStyle = `rgba(${90 + random() * 60},${70 + random() * 50},40,${random() * 0.035})`;
    const radius = random() * width * 0.16;
    context.beginPath();
    context.ellipse(
      random() * width,
      random() * height,
      radius,
      radius * random(),
      random() * 3,
      0,
      7,
    );
    context.fill();
  }
}

function drawRules({ context, width, height, line, unit }: PageCanvas, ruled = false) {
  const stroke = (x1: number, y1: number, x2: number, y2: number) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  };
  context.lineWidth = 0.8 * unit;
  context.strokeStyle = 'rgba(70,110,150,.20)';
  if (ruled) for (let i = 2; i < LINES; i++) stroke(0, i * line, width, i * line);
  context.strokeStyle = 'rgba(170,50,50,.35)';
  stroke(width * 0.13, 0, width * 0.13, height);
}

function drawStoryboard(
  { context, width, height, line, unit, random }: PageCanvas,
  firstSketch: number,
) {
  const frame = { width: width * 0.38, height: height * 0.185 };
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 2; column++) {
      const x = width * (0.1 + column * 0.43);
      const y = height * (0.07 + row * 0.31);
      const below = y + frame.height;
      context.globalAlpha = 0.9;
      context.lineWidth = 1.5 * unit;
      context.strokeRect(x, y, frame.width, frame.height);
      drawSketch(context, firstSketch + row * 2 + column, { x, y, ...frame }, random);

      context.globalAlpha = 0.75;
      context.lineWidth = 1.1 * unit;
      const size = line * 0.34;
      scribble(
        context,
        { x, baseline: below + line * 0.75, width: frame.width * (0.6 + random() * 0.4), size },
        random,
      );
      scribble(
        context,
        { x, baseline: below + line * 1.45, width: frame.width * (0.3 + random() * 0.5), size },
        random,
      );
    }
  }
}

function writeText({ context, width, line, unit, random }: PageCanvas) {
  for (let i = 2; i < LINES - 1; i++) {
    if (random() < 0.12) continue;
    const indent = random() < 0.3 ? 0.16 : 0;
    const share = random() < 0.3 ? 0.35 + random() * 0.5 : 0.94 + random() * 0.06;
    context.globalAlpha = 0.65 + random() * 0.3;
    scribble(
      context,
      {
        x: width * (0.16 + indent),
        baseline: (i - 0.1) * line,
        width: width * (0.8 - indent) * share,
        size: line * 0.44,
      },
      random,
    );
    if (random() >= 0.13) continue;
    // underlined by hand, never quite level
    context.lineWidth = 2.4 * unit;
    context.beginPath();
    context.moveTo(width * 0.2, (i - 0.3) * line);
    context.lineTo(width * (0.3 + random() * 0.5), (i - 0.35) * line);
    context.stroke();
    context.lineWidth = 1.5 * unit;
  }
}

/** The director's red pencil. */
function drawCorrections({ context, width, height, line, unit, random }: PageCanvas) {
  context.globalAlpha = 0.8;
  context.strokeStyle = '#a2281c';
  context.lineWidth = 2 * unit;
  const x = width * (0.4 + random() * 0.3);
  const y = height * (0.3 + random() * 0.4);
  context.beginPath();
  context.ellipse(x, y, width * 0.17, line * 0.9, -0.06, 0, 6.6);
  context.stroke();
  const baseline = height * (0.12 + random() * 0.1);
  scribble(context, { x: width * 0.6, baseline, width: width * 0.28, size: line * 0.5 }, random);
}

function drawCoffeeRing({ context, width, height, unit }: PageCanvas) {
  context.globalAlpha = 0.8;
  context.strokeStyle = 'rgba(110,62,20,.30)';
  context.lineWidth = 4 * unit;
  context.beginPath();
  context.arc(width * 0.7, height * 0.78, width * 0.13, 0.3, 6.1);
  context.stroke();
}
