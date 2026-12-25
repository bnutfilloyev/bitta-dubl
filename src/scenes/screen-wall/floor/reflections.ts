import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import { bakedLightOf } from '../baked-light';
import '../chunks';
import { WALL_HEIGHT, type Layout, type Wall } from '../layout';
import vertexShader from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import { softboxGeometry } from '../stage/softbox';
import { matrixOf, screenGeometry } from '../wall/screens';
import screensFragmentShader from './reflected-screens.frag.glsl?raw';
import screensVertexShader from './reflected-screens.vert.glsl?raw';
import softboxShader from './reflected-softbox.frag.glsl?raw';
import stageShader from './reflected-stage.frag.glsl?raw';
import wallShader from './reflected-wall.frag.glsl?raw';

const SMEAR_SAMPLES = { high: 6, mid: 4, low: 3 };

/**
 * What the wet floor mirrors. There is no mirror pass: the things hang upside down under the floor,
 * and their shaders let through as much as the floor mirrors where they are seen.
 */
export class FloorReflections extends THREE.Group {
  constructor(context: SceneContext, layout: Layout, shared: SharedUniforms) {
    super();
    const { tier } = context.quality;
    this.scale.y = -1;
    this.add(
      new THREE.Mesh(
        wallGeometry(layout.wall),
        new THREE.ShaderMaterial({
          side: THREE.DoubleSide,
          defines: { SAMPLES: SMEAR_SAMPLES[tier] },
          uniforms: shared,
          vertexShader,
          fragmentShader: wallShader,
        }),
      ),
      looseScreens(layout, shared),
      softbox(layout, shared),
    );
    if (tier !== 'low') this.add(stage(context, shared));
  }
}

/** The wall as one curved sheet. */
function wallGeometry({ center, radius, halfAngle }: Wall) {
  const geometry = new THREE.PlaneGeometry(2 * halfAngle, WALL_HEIGHT, 60, 1);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const angle = position.getX(i);
    position.setXYZ(
      i,
      center.x + radius * Math.sin(angle),
      position.getY(i) + WALL_HEIGHT / 2,
      center.y - radius * Math.cos(angle),
    );
  }
  return geometry;
}

/** The screens that stand on the floor in front of the wall. */
function looseScreens({ screens }: Layout, shared: SharedUniforms) {
  const SIZE_WITH_MARGIN = 1.24;
  // they come last in the list
  const first = screens.findIndex(({ area }) => !area);
  const loose = screens.slice(first);
  const mesh = new THREE.InstancedMesh(
    screenGeometry(new THREE.PlaneGeometry(SIZE_WITH_MARGIN, SIZE_WITH_MARGIN), loose, first),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: shared,
      vertexShader: screensVertexShader,
      fragmentShader: screensFragmentShader,
    }),
    loose.length,
  );
  loose.forEach((screen, i) => mesh.setMatrixAt(i, matrixOf(screen)));
  return mesh;
}

function softbox(layout: Layout, shared: SharedUniforms) {
  /** on each side, as a share of the lamp: ripples push the edges outwards */
  const MARGIN = 0.08;
  return new THREE.Mesh(
    softboxGeometry(layout.softbox, 1 + 2 * MARGIN),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      defines: { MARGIN },
      uniforms: shared,
      vertexShader,
      fragmentShader: softboxShader,
    }),
  );
}

/** Stands, cases, truss and crane. */
function stage(context: SceneContext, shared: SharedUniforms) {
  const mesh: THREE.Mesh = context.nodes.bake_stage.mesh.clone();
  mesh.material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...bakedLightOf(context, 'bake_stage') },
    vertexShader,
    fragmentShader: stageShader,
  });
  return mesh;
}
