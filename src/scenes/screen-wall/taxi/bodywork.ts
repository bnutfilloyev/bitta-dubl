import * as THREE from 'three';
import { PREMULTIPLIED } from '../../../effects/blending';
import type { SceneContext } from '../../../engine/types';
import { bakedLightOf } from '../baked-light';
import '../chunks';
import type { Layout } from '../layout';
import vertexShader from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import { BACK_LIGHTS } from '../stage/stage-lamps';
import fragmentShader from './bodywork.frag.glsl?raw';
import { FINISHES, type CarLamp, type Finish } from './finishes';

/** Lamps that show as points of light in the lacquer. */
const HIGHLIGHTS = [
  { position: BACK_LIGHTS[0].from, color: new THREE.Color(1, 0.66, 0.36) },
  { position: BACK_LIGHTS[1].from, color: new THREE.Color(0.6, 0.76, 1) },
  { position: new THREE.Vector3(-5.5, 2.5, -2.1), color: new THREE.Color(1, 0.8, 0.56) },
  { position: new THREE.Vector3(6.9, 2.7, -2.35), color: new THREE.Color(0.6, 0.76, 1) },
];

/** Colours of the lamps of the car, black = off. */
export type LampColors = Record<CarLamp, THREE.Color>;

/** Makes the materials of the taxi. They are live: the lacquer mirrors the screens themselves. */
export class Bodywork {
  constructor(
    private readonly context: SceneContext,
    private readonly halfTrack: Layout['car']['halfTrack'],
    private readonly lamps: LampColors,
    private readonly shared: SharedUniforms,
  ) {}

  /** One for each entry in FINISHES, under the same name. */
  createMaterials(isReflected: boolean): Record<string, THREE.ShaderMaterial> {
    return Object.fromEntries(
      Object.entries(FINISHES).map(([name, finish]) => {
        const isBaked = name in this.context.nodes;
        const baked = isBaked ? bakedLightOf(this.context, name) : undefined;
        return [name, this.createMaterial(finish, isReflected, baked)];
      }),
    );
  }

  createMaterial(
    { color = [0, 0, 0], lamp, reflectance, gloss, blur, opacity, isPaint, isInWheelArch }: Finish,
    isReflected: boolean,
    baked?: ReturnType<typeof bakedLightOf>,
  ) {
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      defines: {
        LAMPS: HIGHLIGHTS.length,
        BAKED: baked !== undefined,
        PAINT: isPaint ?? false,
        IN_WHEEL_ARCH: isInWheelArch ?? false,
        REFLECTED: isReflected,
      },
      uniforms: {
        ...this.shared,
        ...baked,
        uColor: { value: new THREE.Color(...color) },
        uEmission: { value: lamp ? this.lamps[lamp] : new THREE.Color(0, 0, 0) },
        uReflectance: { value: reflectance },
        uGloss: { value: gloss },
        uBlur: { value: blur },
        uOpacity: { value: opacity ?? 1 },
        uHalfTrack: { value: this.halfTrack },
        uLampPosition: { value: HIGHLIGHTS.map(({ position }) => position) },
        uLampColor: { value: HIGHLIGHTS.map((highlight) => highlight.color) },
      },
      vertexShader,
      fragmentShader,
    });
    if (opacity !== undefined) {
      // what the glass mirrors stays bright however clear it is
      material.setValues(PREMULTIPLIED);
    }
    return material;
  }
}
