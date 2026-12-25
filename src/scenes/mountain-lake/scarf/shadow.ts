import * as THREE from 'three';
import { clamp, lerp } from '../../../engine/math';
import { SAMPLES, type CenterLine } from './center-line';

const COLUMNS = 128;
/** The shadow needs only every second sample of the cloth. */
const STRIDE = 2;
/** In columns. Neighbours further apart than this lie on different sides of the lamp. */
const LARGEST_STEP = 40;

/** What a lamp sees of the scarf in one direction. Heights are slopes seen from the lamp. */
interface Slice {
  column: number;
  low: number;
  high: number;
  distance: number;
}

/**
 * A shadow map with one row per headlight, for headlights.glsl. The beams, the road, the snow and
 * the mist all read it, so the shadow of the wool is red in every one of them.
 */
export class ScarfShadow {
  readonly texture: THREE.DataTexture;
  private readonly texels: Uint16Array<ArrayBuffer>;
  private readonly low = new Float32Array(COLUMNS);
  private readonly high = new Float32Array(COLUMNS);
  private readonly distance = new Float32Array(COLUMNS);

  constructor(private readonly lamps: THREE.Vector3[]) {
    this.texels = new Uint16Array(COLUMNS * lamps.length * 4);
    this.texture = new THREE.DataTexture(
      this.texels,
      COLUMNS,
      lamps.length,
      THREE.RGBAFormat,
      THREE.HalfFloatType,
    );
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
  }

  cast(line: CenterLine) {
    this.lamps.forEach((lamp, row) => {
      this.draw(line, lamp);
      this.store(row);
    });
    this.texture.needsUpdate = true;
  }

  private draw(line: CenterLine, lamp: THREE.Vector3) {
    this.low.fill(Infinity);
    this.high.fill(-Infinity);
    this.distance.fill(Infinity);
    let last = sliceOf(line, 0, lamp);
    for (let i = STRIDE; i < SAMPLES; i += STRIDE) {
      const next = sliceOf(line, i, lamp);
      if (Math.abs(next.column - last.column) < LARGEST_STEP) this.fill(last, next);
      last = next;
    }
  }

  /** Draws the cloth between two samples. The outer columns stay empty, they are the border. */
  private fill(from: Slice, to: Slice) {
    const { low, high, distance } = this;
    const width = to.column - from.column;
    const first = Math.max(1, Math.floor(Math.min(from.column, to.column)));
    const last = Math.min(COLUMNS - 2, Math.ceil(Math.max(from.column, to.column)));
    for (let column = first; column <= last; column++) {
      const share = Math.abs(width) < 1e-3 ? 1 : clamp((column - from.column) / width);
      low[column] = Math.min(low[column], lerp(from.low, to.low, share));
      high[column] = Math.max(high[column], lerp(from.high, to.high, share));
      distance[column] = Math.min(distance[column], lerp(from.distance, to.distance, share));
    }
  }

  private store(row: number) {
    const { low, high, distance, texels } = this;
    const isCloth = (column: number) => distance[column] < Infinity;
    for (let column = 0; column < COLUMNS; column++) {
      // the filter blends neighbours, so an empty column beside the cloth takes over its height
      const source = [column, column - 1, column + 1].find(isCloth);
      const texel =
        source === undefined
          ? [0, 0, 0, 0]
          : [
              (low[source] + high[source]) / 2,
              (high[source] - low[source]) / 2,
              distance[source],
              source === column ? 1 : 0,
            ];
      texels.set(
        texel.map((value) => THREE.DataUtils.toHalfFloat(value)),
        (row * COLUMNS + column) * 4,
      );
    }
  }
}

function sliceOf({ data }: CenterLine, sample: number, lamp: THREE.Vector3): Slice {
  const place = sample * 4;
  const breadth = (2 * SAMPLES + sample) * 4;
  const toX = data[place] - lamp.x;
  const toY = data[place + 1] - lamp.y;
  const toZ = data[place + 2] - lamp.z;
  const distance = Math.hypot(toX, toZ);
  // cloth that lies flat still has some thickness
  const halfHeight = 0.5 * data[place + 3] * (Math.abs(data[breadth + 1]) * 0.92 + 0.08) + 0.012;
  const slope = toZ / Math.max(-toX, 0.02);
  return {
    // as shadowColumn in headlights.glsl
    column: ((slope / (1 + Math.abs(slope))) * 0.5 + 0.5) * COLUMNS,
    low: (toY - halfHeight) / Math.max(distance, 0.2),
    high: (toY + halfHeight) / Math.max(distance, 0.2),
    distance,
  };
}
