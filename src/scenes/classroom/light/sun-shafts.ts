import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { fromBlender } from '../../../engine/ring';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import fragmentShader from './sun-shafts.frag.glsl?raw';
import vertexShader from './sun-shafts.vert.glsl?raw';
import { WINDOW_WALL, type Sunlight } from './sunlight';

const SHEETS_PER_WINDOW = { high: 8, mid: 6, low: 4 };

/** Sunlight in the dusty air: upright sheets that stand side by side along the rays. */
export class SunShafts extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  private readonly intensity: number;
  /** corners of all triangles that stay when it gets dark */
  private readonly cornersInTheDark: number;

  constructor({ quality, uniforms }: SceneContext, sunlight: Sunlight) {
    const sheets = SHEETS_PER_WINDOW[quality.tier];
    super(
      sheetGeometry(sunlight, sheets),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        uniforms: {
          ...sunlight.uniforms,
          uTime: uniforms.uTime,
          uEye: uniforms.uEye,
          uIntensity: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.intensity = 0.25 / sheets;
    this.cornersInTheDark = (sheets / 2) * sunlight.windowCenters.length * TRIANGLES.length;
    this.frustumCulled = false;
    this.renderOrder = 5;
  }

  update({ power, presence, sun, darkness }: Moment) {
    this.material.uniforms.uIntensity.value = power * presence * this.intensity * sun;
    // the sheets that have faded out come last, they need not be drawn
    this.geometry.setDrawRange(0, darkness > 0.999 ? this.cornersInTheDark : Infinity);
  }
}

/** The way of the light in metres from the wall, and the lower and upper edge of a sheet there. */
const WAY = { from: 0.12, to: 10.2 };
const HEIGHT = { from: 0.95, to: 3.25 };
const WINDOW_WIDTH = 1.1;

/** The two triangles of a sheet. */
const TRIANGLES = [0, 1, 2, 0, 2, 3];

function sheetGeometry({ windowCenters, slope }: Sunlight, sheetsPerWindow: number) {
  // every second sheet fades out in the dark, and those come last
  const sheets = [false, true].flatMap((isFading) =>
    windowCenters.flatMap((center) =>
      Array.from({ length: sheetsPerWindow / 2 }, (_, i) => {
        const place = (2 * i + Number(isFading) + 0.5) / sheetsPerWindow;
        return { atWindow: center + (place - 0.5) * WINDOW_WIDTH, isFading };
      }),
    ),
  );
  const corners = sheets.flatMap(({ atWindow }) => cornersOf(atWindow, slope));
  const fades = sheets.flatMap(({ isFading }) => Array<number>(4).fill(Number(isFading)));
  return new THREE.BufferGeometry()
    .setFromPoints(corners)
    .setAttribute('aIsFading', new THREE.Float32BufferAttribute(fades, 1))
    .setIndex(sheets.flatMap((_, i) => TRIANGLES.map((corner) => i * 4 + corner)));
}

/** The lower and the upper edge of a sheet lie along the rays of the sun. */
function cornersOf(atWindow: number, { inwards, down }: Sunlight['slope']) {
  const onRay = (way: number, height: number) =>
    fromBlender([WINDOW_WALL + way, atWindow - inwards * way, height - down * way]);
  return [
    onRay(WAY.from, HEIGHT.from),
    onRay(WAY.to, HEIGHT.from),
    onRay(WAY.to, HEIGHT.to),
    onRay(WAY.from, HEIGHT.to),
  ];
}
