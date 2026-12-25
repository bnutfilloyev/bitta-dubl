import * as THREE from 'three';

const [WIDTH, HEIGHT] = [4, 2];

/** The light that a picture throws into the room, as a linear colour. */
export function meanColorOf(picture: CanvasImageSource) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(picture, 0, 0, WIDTH, HEIGHT);
  const { data } = context.getImageData(0, 0, WIDTH, HEIGHT);
  const mean = [0, 0, 0, 0];
  data.forEach((value, i) => (mean[i % 4] += (value / 255) ** 2.2 / (WIDTH * HEIGHT)));
  return new THREE.Color(mean[0], mean[1], mean[2]);
}
