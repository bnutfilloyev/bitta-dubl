import * as THREE from 'three';
import type { BakedSurface } from '../../../engine/baked-surface';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { liveLightMaps } from '../surfaces/light-maps';
import liveLight from '../surfaces/live-light.glsl?raw';
import type { Board } from './board';
import boardPose from './board-pose.vert.glsl?raw';
import { BoardPoses } from './board-poses';
import houseSurface from './house-surface.glsl?raw';

const PART = 'dyn_house';

/** One mesh for all boards. A small texture tells the shader where each of them is. */
export class House extends THREE.Mesh<THREE.BufferGeometry, BakedSurface> {
  private readonly poses: BoardPoses;
  private readonly finished = { value: 0 };

  constructor(context: SceneContext, layout: Layout, boards: Board[], shared: SharedUniforms) {
    const baked = context.nodes[PART];
    super(new THREE.BufferGeometry(), baked.mesh.material);
    this.frustumCulled = false;
    // house.bin has the same house, but every board in its own axes
    baked.clear();
    void context.loadBuffer('house.bin').then((buffer) => {
      this.geometry = readHouse(buffer);
    });

    this.poses = new BoardPoses(boards);
    this.material.extend({
      key: 'little-house boards',
      uniforms: {
        ...shared,
        ...liveLightMaps(context, PART, layout.lightRanges[PART]),
        uBoardPoses: { value: this.poses.texture },
        uHouseFinished: this.finished,
      },
      vertexDeclarations: boardPose,
      vertexShape: 'poseBoard(transformed, objectNormal);',
      declarations: `
        #include <little_house_sunlight>
        #include <little_house_skylight>
        ${liveLight}
        ${houseSurface}`,
      finish: 'light = relight(light, vMapUv, facing, grain, lensDistance);',
    });
  }

  update({ t, building, doorAngle }: Moment) {
    this.finished.value = building.finished;
    this.poses.update(t, doorAngle);
  }
}

/**
 * The file holds the number of vertices and of corners. Then come, one block after the other, the
 * places with the number of the board, the normals, the places in the texture and the corners.
 */
function readHouse(buffer: ArrayBuffer) {
  const [vertices, corners] = new Uint32Array(buffer, 0, 2);
  const placesAt = 8;
  const normalsAt = placesAt + vertices * 8;
  const uvsAt = normalsAt + vertices * 4;
  const cornersAt = uvsAt + vertices * 4;

  const places = new THREE.InterleavedBuffer(new Int16Array(buffer, placesAt, vertices * 4), 4);
  const normals = new THREE.InterleavedBuffer(new Int8Array(buffer, normalsAt, vertices * 4), 4);
  const uvs = new Uint16Array(buffer, uvsAt, vertices * 2);
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.InterleavedBufferAttribute(places, 3, 0))
    .setAttribute('aBoard', new THREE.InterleavedBufferAttribute(places, 1, 3))
    .setAttribute('normal', new THREE.InterleavedBufferAttribute(normals, 3, 0, true))
    .setAttribute('uv', new THREE.BufferAttribute(uvs, 2, true))
    .setIndex(new THREE.BufferAttribute(new Uint32Array(buffer, cornersAt, corners), 1));
}
