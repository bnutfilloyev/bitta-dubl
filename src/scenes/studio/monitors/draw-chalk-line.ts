import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import { seededRandom } from '../../../engine/random';

type Point = [x: number, y: number];

const WIDTH = 768;
const HEIGHT = 576;
/** The path below was drawn on a board 1024 units wide. */
const SCALE = WIDTH / 1024;

const STAIRS_AND_DOOR: Point[] = [
  [36, 604],
  [250, 598],
  [252, 545],
  [330, 543],
  [329, 490],
  [410, 488],
  [409, 436],
  [490, 434],
  [488, 168],
  [652, 166],
  [654, 436],
  [492, 436],
  [578, 486],
  [580, 214],
  [490, 168],
];

/**
 * One chalk line that never leaves the board: up the stairs, round the door, into a spiral.
 * The red channel tells when a spot is drawn, 0..1, the green one how much chalk lies on it.
 */
export function drawChalkLine() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  // drawn by the processor, because every graphics card softens the edges in its own way
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const line = trembling([...STAIRS_AND_DOOR, ...arch(), ...spiral()]);
  drawOrder(context, line);
  drawGrains(context, line);
  const texture = new THREE.CanvasTexture(canvas);
  // mipmaps would mix the order of neighbouring strokes
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

function arch() {
  return Array.from({ length: 27 }, (_, i): Point => {
    const share = i / 26;
    return [490 + 330 * share, 168 - 105 * Math.sin(share * 2.6)];
  });
}

function spiral() {
  return Array.from({ length: 90 }, (_, i): Point => {
    const share = (i + 1) / 90;
    const angle = -1.95 + share * 17;
    const radius = 92 * (1 - share * 0.93);
    return [852 + Math.cos(angle) * radius, 205 + Math.sin(angle) * radius];
  });
}

/** The same path in short steps, drawn by a hand that is not quite steady. */
function trembling(path: Point[]) {
  const line: Point[] = [];
  for (let i = 1; i < path.length; i++) {
    const [fromX, fromY] = path[i - 1];
    const [toX, toY] = path[i];
    const steps = Math.max(1, Math.round(Math.hypot(toX - fromX, toY - fromY) / 3));
    for (let step = 0; step < steps; step++) {
      const share = step / steps;
      const n = line.length;
      const x = lerp(fromX, toX, share) + Math.sin(n * 0.05) * 2.2 + Math.sin(n * 0.017) * 3;
      const y = lerp(fromY, toY, share) + Math.cos(n * 0.043) * 2;
      line.push([x * SCALE, y * SCALE]);
    }
  }
  return line;
}

/** Drawn from the end to the start: where the line crosses itself, the first stroke counts. */
function drawOrder(context: CanvasRenderingContext2D, line: Point[]) {
  context.fillStyle = '#f00';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.lineCap = 'round';
  context.lineWidth = 17 * SCALE;
  for (let i = line.length - 2; i >= 0; i--) {
    context.strokeStyle = `rgb(${Math.round((i / line.length) * 250)},0,0)`;
    context.beginPath();
    context.moveTo(...line[i]);
    context.lineTo(...line[i + 1]);
    context.stroke();
  }
}

function drawGrains(context: CanvasRenderingContext2D, line: Point[]) {
  const random = seededRandom(77);
  // leaves the red channel as it is
  context.globalCompositeOperation = 'screen';
  context.fillStyle = '#0f0';
  for (const [x, y] of line) {
    for (let i = 0; i < 26; i++) {
      const radius = (random() + random() - 1) * 6.4 * SCALE;
      const angle = random() * 6.28;
      context.globalAlpha = 0.25 + random() * 0.5;
      context.fillRect(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.5, 1.5);
    }
  }
}
