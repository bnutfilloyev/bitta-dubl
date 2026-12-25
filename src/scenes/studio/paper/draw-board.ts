import * as THREE from 'three';
import { seededRandom } from '../../../engine/random';
import { drawSketch, scribble } from './hand-drawing';

/** Frames of the storyboard in each row. */
const ROWS = [4, 4, 2];

/** A chalk canvas. White on nothing: the shader reads only how much chalk there is. */
interface ChalkCanvas {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** keeps the look of the chalk at any size of the texture */
  unit: number;
  random: () => number;
}

/** The storyboard on the blackboard. */
export function drawBoard(width: number) {
  const height = Math.round(width * 0.456);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = '#fff';
  const chalk = { context, width, height, unit: width / 1536, random: seededRandom(99) };
  drawStoryboard(chalk);
  writeNotes(chalk);
  circleOneFrame(chalk);
  wearOff(chalk);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function drawStoryboard({ context, width, height, unit, random }: ChalkCanvas) {
  const frame = { x: 0, y: 0, width: width * 0.165, height: height * 0.235 };
  ROWS.forEach((columns, row) => {
    for (let column = 0; column < columns; column++) {
      const x = width * (0.045 + column * 0.235) + (random() - 0.5) * 10 * unit;
      const y = height * (0.07 + row * 0.315) + (random() - 0.5) * 8 * unit;
      context.save();
      context.globalAlpha = 0.55 + random() * 0.3;
      context.lineWidth = 3.2 * unit;
      context.translate(x, y);
      context.rotate((random() - 0.5) * 0.035);
      context.strokeRect(0, 0, frame.width, frame.height);
      drawSketch(context, row * 5 + column * 5, frame, random);

      context.globalAlpha *= 0.8;
      context.lineWidth = 2.4 * unit;
      scribble(
        context,
        {
          x: 2,
          baseline: frame.height + height * 0.035,
          width: frame.width * (0.4 + random() * 0.5),
          size: height * 0.017,
        },
        random,
      );
      context.lineWidth = 3.2 * unit;
      if (column < columns - 1) drawArrow(context, frame.width, frame.height);
      context.restore();
    }
  });
}

/** From a frame to the next one. */
function drawArrow(context: CanvasRenderingContext2D, width: number, height: number) {
  const [tipX, tipY] = [width * 1.3, height * 0.5];
  context.beginPath();
  context.moveTo(width * 1.06, tipY);
  context.lineTo(tipX, tipY);
  context.lineTo(width * 1.22, height * 0.42);
  context.moveTo(tipX, tipY);
  context.lineTo(width * 1.22, height * 0.58);
  context.stroke();
}

function writeNotes({ context, width, height, unit, random }: ChalkCanvas) {
  context.globalAlpha = 0.6;
  context.lineWidth = 3 * unit;
  for (let i = 0; i < 4; i++) {
    scribble(
      context,
      {
        x: width * 0.55,
        baseline: height * (0.74 + i * 0.055),
        width: width * (0.38 - random() * 0.14),
        size: height * 0.026,
      },
      random,
    );
  }
}

function circleOneFrame({ context, width, height, unit }: ChalkCanvas) {
  context.globalAlpha = 0.7;
  context.lineWidth = 4 * unit;
  context.beginPath();
  context.ellipse(width * 0.6, height * 0.19, width * 0.105, height * 0.16, 0, 0.2, 6.7);
  context.stroke();
}

/** Chalk skips the pores of the board, and a sleeve has wiped over it here and there. */
function wearOff({ context, width, height, unit, random }: ChalkCanvas) {
  context.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26_000; i++) {
    context.globalAlpha = 0.25 + random() * 0.6;
    context.fillRect(
      random() * width,
      random() * height,
      1 + random() * 2.4 * unit,
      1 + random() * 2 * unit,
    );
  }
  context.globalAlpha = 0.28;
  for (let i = 0; i < 7; i++) {
    context.lineWidth = (20 + random() * 40) * unit;
    const x = random() * width;
    const y = random() * height;
    const end = x + 380 * unit * random();
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + 200 * unit, y - 60 * unit, end, y + 50 * unit);
    context.stroke();
  }
}
