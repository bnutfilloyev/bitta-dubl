import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { mixSunlight } from '../daylight';
import type { Moment } from '../moment';
import { OffscreenPass } from '../offscreen-pass';
import marchFragment from './haze-march.frag.glsl?raw';
import marchVertex from './haze-march.vert.glsl?raw';
import sheetFragment from './haze-sheet.frag.glsl?raw';
import sheetVertex from './haze-sheet.vert.glsl?raw';

/** Depths at which the air is cut into slices, from the wheels to the rail. */
const CUTS = {
  fine: [-9.2, -7.9, -6.5, -4.6, -2.4, 0],
  coarse: [-9.2, -6.5, -3.2, 0.4],
};
/** The slices lie side by side in one texture. */
const TILES = { COLUMNS: 3, ROWS: 2 };
const GOLD = new THREE.Color(0.31, 0.152, 0.026);

/**
 * Shafts of sunlight in the air of the tower. The air is cut into slices, and the front of each one
 * is a sheet that shows the light behind it, so railings and posts stand in front of the right part
 * of it. The rays are marched into a small texture first, because shafts are soft anyway.
 */
export class Haze extends THREE.Group {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly worldToSet: THREE.Matrix4;
  private readonly screenToSet = new THREE.Matrix4();
  private readonly color = new THREE.Color();
  private readonly march: THREE.ShaderMaterial;
  private readonly pass: OffscreenPass;

  constructor(
    { uniforms, renderer, camera, quality }: SceneContext,
    sunlight: Record<string, THREE.IUniform>,
  ) {
    super();
    this.camera = camera;
    this.worldToSet = uniforms.uWorldToSet.value;

    const isLow = quality.tier === 'low';
    const slices = sliceAir(isLow ? CUTS.coarse : CUTS.fine);
    this.march = new THREE.ShaderMaterial({
      defines: TILES,
      uniforms: {
        ...sunlight,
        uScreenToSet: { value: this.screenToSet },
        uEye: uniforms.uEye,
        uTime: { value: 0 },
      },
      vertexShader: marchVertex,
      fragmentShader: marchFragment,
    });
    this.pass = new OffscreenPass(
      renderer,
      new THREE.WebGLRenderTarget(isLow ? 768 : 1024, 512, {
        depthBuffer: false,
        type: THREE.HalfFloatType,
      }),
      new THREE.Mesh(instances(new THREE.PlaneGeometry(2, 2), { aSlice: slices }), this.march),
    );
    this.add(sheets(slices, this.color, this.pass.texture));
  }

  update(moment: Moment) {
    this.visible = moment.isInSight;
    if (!moment.isInSight) return;
    mixSunlight(this.color, moment, 0.165, GOLD).multiplyScalar(moment.airLevel);

    const { camera, march } = this;
    // the camera has moved, but three.js updates its matrices only when it draws the film
    camera.updateMatrixWorld();
    this.screenToSet
      .multiplyMatrices(this.worldToSet, camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse);
    march.uniforms.uTime.value = moment.time;
    this.pass.render();
  }

  override dispose() {
    super.dispose();
    this.pass.dispose();
  }
}

/** One row per slice: its front, its back, and the column and row of its tile. */
const sliceAir = (cuts: number[]) =>
  cuts
    .slice(1)
    .map((front, i) => [front, cuts[i], i % TILES.COLUMNS, Math.floor(i / TILES.COLUMNS)]);

function sheets(slices: number[][], color: THREE.Color, light: THREE.Texture) {
  const mesh = new THREE.Mesh(
    instances(new THREE.PlaneGeometry(13.8, 8.4), { aSlice: slices }),
    new THREE.ShaderMaterial({
      ...ADDITIVE,
      defines: TILES,
      uniforms: { uColor: { value: color }, uSlices: { value: light } },
      vertexShader: sheetVertex,
      fragmentShader: sheetFragment,
    }),
  );
  mesh.position.y = 4;
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}
