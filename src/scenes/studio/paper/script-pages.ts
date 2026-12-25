import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import { clamp } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import '../chunks';
import type { Layout, Page, Sheet } from '../layout';
import type { RoomLight } from '../light/room-light';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { COLUMNS, drawPages, ROWS } from './draw-pages';
import fragmentShader from './script-pages.frag.glsl?raw';
import vertexShader from './script-pages.vert.glsl?raw';

const SHEET_SIZE = { width: 0.21, height: 0.285 };
/** Drawings of the pages that lie on the desk. */
const SHEET_DRAWINGS = [3, 1, 0];
/** Just above the baked desk, otherwise the two surfaces flicker. */
const SHEET_LIFT = 0.0012;

/** One page as the shader needs it. The directions carry the size of the page. */
interface Placement {
  /** middle of the upper edge */
  top: THREE.Vector3;
  right: THREE.Vector3;
  down: THREE.Vector3;
  drawing: number;
  seed: number;
  hanging: boolean;
  /** 0..1, how much of the fire's heat it gets */
  heat: number;
}

/** Script pages: nine on the wire, three on the desk. */
export class ScriptPages extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(
    { pages, sheets, tubes }: Layout,
    light: RoomLight,
    shared: SharedUniforms,
    tier: Quality['tier'],
  ) {
    const fireX = tubes[3].center.x;
    const onWire = pages.map((page, i) => hang(page, i, fireX));
    const onDesk = sheets.map((sheet, i) => layDown(sheet, i));
    super(
      pageGeometry([...onWire, ...onDesk]),
      new THREE.ShaderMaterial({
        defines: { COLUMNS, ROWS },
        side: THREE.DoubleSide,
        uniforms: {
          ...shared,
          ...light.uniforms,
          uPages: { value: drawPages(tier === 'low' ? 1024 : 2048) },
          uDraught: { value: 0 },
          uBurnFront: { value: 0 },
          uBurnLevel: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
  }

  update({ draught, burn }: Moment) {
    const { uDraught, uBurnFront, uBurnLevel } = this.material.uniforms;
    uDraught.value = draught;
    uBurnFront.value = burn.front;
    uBurnLevel.value = burn.level;
  }
}

function hang({ top, width, height, tilt, drawing }: Page, i: number, fireX: number): Placement {
  const turn = Math.sin(i * 2.4) * 0.1;
  return {
    top,
    right: new THREE.Vector3(
      Math.cos(tilt) * Math.cos(turn),
      -Math.sin(tilt),
      Math.sin(turn),
    ).multiplyScalar(width),
    down: new THREE.Vector3(-Math.sin(tilt), -Math.cos(tilt), 0).multiplyScalar(height),
    drawing,
    seed: i * 1.7,
    hanging: true,
    heat: clamp(1.25 - Math.abs(top.x - fireX) * 0.62),
  };
}

function layDown({ center, turn }: Sheet, i: number): Placement {
  const { width, height } = SHEET_SIZE;
  const down = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(height);
  const top = center.clone().addScaledVector(down, -0.5);
  top.y += SHEET_LIFT;
  return {
    top,
    right: new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)).multiplyScalar(width),
    down,
    drawing: SHEET_DRAWINGS[i],
    seed: i * 2.3,
    hanging: false,
    heat: 0,
  };
}

function pageGeometry(placements: Placement[]) {
  const page = new THREE.PlaneGeometry(1, 1, 12, 18).translate(0, -0.5, 0);
  return instances(page, {
    aTop: placements.map(({ top }) => top.toArray()),
    aRight: placements.map(({ right }) => right.toArray()),
    aDown: placements.map(({ down }) => down.toArray()),
    aDrawing: placements.map(({ drawing }) => [drawing]),
    aSeed: placements.map(({ seed }) => [seed]),
    aHanging: placements.map(({ hanging }) => [hanging ? 1 : 0]),
    aHeat: placements.map(({ heat }) => [heat]),
  });
}
