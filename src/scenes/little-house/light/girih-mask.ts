import * as THREE from 'three';
import type { Lattice } from '../layout';

const SIZE = 1024;

/**
 * The window has a girih, a lattice of stars. This is a picture of its bars, black on white. The
 * mip levels give the soft edges of the light.
 */
export function drawGirih({ lines, bar_width }: Lattice) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, SIZE, SIZE);
  context.lineCap = 'round';
  context.lineWidth = bar_width * SIZE * 1.05;
  context.beginPath();
  for (const [x1, y1, x2, y2] of lines) {
    context.moveTo(x1 * SIZE, (1 - y1) * SIZE);
    context.lineTo(x2 * SIZE, (1 - y2) * SIZE);
  }
  context.stroke();
  return new THREE.CanvasTexture(canvas);
}
