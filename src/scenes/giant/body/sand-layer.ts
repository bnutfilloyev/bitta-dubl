import * as THREE from 'three';
import '../chunks';
import coreVertex from './core.vert.glsl?raw';
import grainsVertex from './grains.vert.glsl?raw';
import fragmentShader from './sand.frag.glsl?raw';
import tornSandVertex from './torn-sand.vert.glsl?raw';

interface LayerDef {
  vertexShader: string;
  /** picks the random numbers of the layer */
  layer: number;
  /** share of the points that it draws */
  share: number;
  /** its sand lies on the ground before the giant comes, see layer 0 in grains.vert.glsl */
  startsOnGround?: boolean;
  transparent?: boolean;
}

/** The core is drawn first, so that the graphics card can skip the grains behind it. */
export const LAYERS: LayerDef[] = [
  { vertexShader: coreVertex, layer: 0, share: 0.42 },
  { vertexShader: grainsVertex, layer: 0, share: 1, startsOnGround: true },
  ...[1, 2, 3, 4].map((layer) => ({ vertexShader: grainsVertex, layer, share: 1 })),
  { vertexShader: tornSandVertex, layer: 7, share: 0.8, transparent: true },
];

/** One pass over the points of the sculpture. */
export class SandLayer extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  readonly startsOnGround: boolean;

  constructor(
    { vertexShader, layer, share, startsOnGround = false, transparent = false }: LayerDef,
    attributes: Record<string, THREE.BufferAttribute>,
    count: number,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(attributes)) {
      geometry.setAttribute(name, attribute);
    }
    // the points lie in random order, so the first part of them is a thinner giant
    geometry.setDrawRange(0, Math.round(count * share));
    super(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          ...uniforms,
          uLayer: { value: layer },
          uLayerSeed: { value: new THREE.Vector2(0.173, 0.377).multiplyScalar(layer) },
        },
        transparent,
        depthWrite: !transparent,
        vertexShader,
        fragmentShader,
      }),
    );
    this.startsOnGround = startsOnGround;
    this.renderOrder = transparent ? 5 : 0;
    this.frustumCulled = false;
  }
}
