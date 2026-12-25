import * as THREE from 'three';
import { WALL_HEIGHT, type Screen, type Wall } from '../layout';
import { randomOf } from '../random-of';

/** What the shaders know about each screen, one row of the table for each. */
export const ROW = {
  /** the last channel, the new one, 0..1 how much of it shows, 0..1 how badly the picture tears */
  channels: 0,
  /** brightness, 0..1 how far it shows the street, 0..1 how calm it is behind a caption */
  levels: 1,
  /** width / height, a random number */
  shape: 2,
  /** place on the wall: angle, bottom, angle width, height */
  area: 3,
} as const;

/** A texture with a column for each screen. */
export class ScreenTable extends THREE.DataTexture {
  private readonly values: Float32Array;
  private readonly screens: number;

  constructor(screens: Screen[]) {
    const values = new Float32Array(screens.length * Object.keys(ROW).length * 4);
    super(values, screens.length, Object.keys(ROW).length, THREE.RGBAFormat, THREE.FloatType);
    this.values = values;
    this.screens = screens.length;
    screens.forEach(({ width, height, area = [] }, i) => {
      this.write('shape', i, width / height, randomOf(i * 3.7));
      this.write('area', i, ...area);
    });
  }

  write(row: keyof typeof ROW, screen: number, ...values: number[]) {
    this.values.set(values, (ROW[row] * this.screens + screen) * 4);
    this.needsUpdate = true;
  }
}

const [MAP_WIDTH, MAP_HEIGHT] = [512, 168];

/** The wall rolled out flat. Every pixel holds the number of the screen there plus 1, or 0. */
export function mapScreens(screens: Screen[], { halfAngle }: Wall) {
  const numbers = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  const column = (angle: number) => Math.round(((angle / halfAngle) * 0.5 + 0.5) * MAP_WIDTH);
  const row = (height: number) => Math.round((height / WALL_HEIGHT) * MAP_HEIGHT);
  screens.forEach(({ area }, i) => {
    if (!area) return;
    const [angle, bottom, angleWidth, height] = area;
    for (let y = row(bottom); y < row(bottom + height); y++) {
      const start = y * MAP_WIDTH;
      numbers.fill(i + 1, start + column(angle), start + column(angle + angleWidth));
    }
  });
  const map = new THREE.DataTexture(numbers, MAP_WIDTH, MAP_HEIGHT, THREE.RedFormat);
  map.needsUpdate = true;
  return map;
}
