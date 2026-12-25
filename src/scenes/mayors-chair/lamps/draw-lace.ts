import * as THREE from 'three';

const WIDTH = 384;
const HEIGHT = 528;

/** Machine lace: a net of slanting threads with rows of rosettes. White is where light passes. */
export function drawLace() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  drawNet(context);
  drawRosettes(context);
  drawHems(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function drawNet(context: CanvasRenderingContext2D) {
  context.strokeStyle = 'rgba(0,0,0,.34)';
  context.lineWidth = 1;
  for (let i = 0; i < 100; i++) {
    const x = i * 5.5;
    context.beginPath();
    context.moveTo(x - 60, 0);
    context.lineTo(x, HEIGHT);
    context.moveTo(x, 0);
    context.lineTo(x - 60, HEIGHT);
    context.stroke();
  }
}

function drawRosettes(context: CanvasRenderingContext2D) {
  for (let row = 0; row < 6; row++) {
    const isShifted = row % 2 === 1;
    for (let i = 0; i < 6; i++) {
      drawRosette(context, 32 + i * 64 + (isShifted ? 32 : 0), 40 + row * 74, isShifted ? 15 : 21);
    }
  }
}

function drawHems(context: CanvasRenderingContext2D) {
  context.fillStyle = 'rgba(0,0,0,.42)';
  context.fillRect(0, 452, WIDTH, 10);
  context.fillRect(0, 0, WIDTH, 14);
  for (let i = 0; i < 7; i++) drawRosette(context, i * 64, 492, 24);
}

/** Eight petals around a dot, in a ring. */
function drawRosette(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.fillStyle = 'rgba(0,0,0,.50)';
  for (let petal = 0; petal < 8; petal++) {
    const angle = (petal * Math.PI) / 4;
    const petalX = x + Math.cos(angle) * radius * 0.58;
    const petalY = y + Math.sin(angle) * radius * 0.58;
    context.beginPath();
    context.ellipse(petalX, petalY, radius * 0.4, radius * 0.17, angle, 0, Math.PI * 2);
    context.fill();
  }
  context.beginPath();
  context.arc(x, y, radius * 0.17, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(0,0,0,.52)';
  context.lineWidth = radius * 0.09;
  context.beginPath();
  context.arc(x, y, radius * 1.08, 0, Math.PI * 2);
  context.stroke();
}
