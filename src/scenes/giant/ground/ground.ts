import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import type { SetInfo } from '../../../engine/types';

/** The relief of the sand in set.json: heights on an even grid, row by row, in Blender axes. */
interface GroundInfo {
  x: [from: number, to: number];
  y: [from: number, to: number];
  columns: number;
  rows: number;
  heights: number[];
}

/** The relief of the sand, for shaders and as a mesh to draw on. */
export class Ground {
  private readonly info: GroundInfo;
  readonly uniforms;

  constructor({ extra }: SetInfo) {
    this.info = extra.ground as GroundInfo;
    const { x, y } = this.info;
    this.uniforms = {
      uGround: { value: this.drawHeights() },
      uGroundCorner: { value: new THREE.Vector2(x[0], y[0]) },
      uGroundSize: { value: new THREE.Vector2(x[1] - x[0], y[1] - y[0]) },
    };
  }

  private drawHeights() {
    const { columns, rows, heights } = this.info;
    // half floats, because not every phone can blend between full ones
    const texture = new THREE.DataTexture(
      Uint16Array.from(heights, (height) => THREE.DataUtils.toHalfFloat(height)),
      columns,
      rows,
      THREE.RedFormat,
      THREE.HalfFloatType,
    );
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }

  /** A sheet that lies `gap` metres above the sand. */
  sheet(gap: number) {
    const { x, y, columns, rows, heights } = this.info;
    const geometry = new THREE.PlaneGeometry(1, 1, columns - 1, rows - 1);
    const points = geometry.getAttribute('position');
    heights.forEach((height, i) => {
      const column = i % columns;
      const row = Math.floor(i / columns);
      const across = lerp(x[0], x[1], column / (columns - 1));
      const inwards = lerp(y[0], y[1], row / (rows - 1));
      points.setXYZ(i, across, height + gap, -inwards);
    });
    geometry.deleteAttribute('normal');
    geometry.deleteAttribute('uv');
    return geometry;
  }
}
