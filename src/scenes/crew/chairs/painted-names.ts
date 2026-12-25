import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { CHAIRS, strikesAt } from '../cues';
import type { Chair, Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { printableSide } from './canvas-backs';
import { drawNames } from './draw-names';
import fragmentShader from './painted-names.frag.glsl?raw';
import vertexShader from './painted-names.vert.glsl?raw';

/**
 * The names on the chairs. The paint multiplies the light that is already on the canvas, so it
 * takes every fold and every lamp. It runs across a chair when its lamp has struck.
 */
export class PaintedNames extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor({ nodes, quality }: SceneContext, { chairs }: Layout, { uTime }: SharedUniforms) {
    super(
      printableSide(nodes.bake_canvas, chairs),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        blending: THREE.CustomBlending,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.OneFactor,
        uniforms: {
          uTime,
          uNames: { value: drawNames(chairs, quality.tier) },
          uPrinted: { value: chairs.map(() => 0) },
          uPaint: { value: chairs.map(paintOn) },
          uChairFacing: { value: chairs.map(({ back }) => back.facing) },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 1;
  }

  update({ t }: Moment) {
    this.material.uniforms.uPrinted.value = Array.from({ length: CHAIRS }, (_, chair) =>
      smoothstep(strikesAt(chair) + 0.004, strikesAt(chair) + 0.026, t),
    );
  }
}

/** How the paint changes the light of the cloth: dark ink on a pale canvas, chalk on a dark one. */
function paintOn({ cloth: [red, green, blue] }: Chair) {
  if (red + green + blue > 0.55) return new THREE.Vector3(0.05, 0.04, 0.035);
  return new THREE.Vector3(0.7 / (red + 0.035), 0.64 / (green + 0.035), 0.53 / (blue + 0.035));
}
