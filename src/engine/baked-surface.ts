import * as THREE from 'three';
import surfaceShader from '../shaders/baked-surface.glsl?raw';
import '../shaders/chunks';

const LAMPS = 3;

/** Live controls on top of the baked light, shared by all surfaces of one set. */
export interface BakedUniforms {
  uTime: THREE.IUniform<number>;
  /** 0 = the lamps of the set are off, 1 = as baked */
  uPower: THREE.IUniform<number>;
  /** colours all lamps of the set */
  uTint: THREE.IUniform<THREE.Color>;
  /** the brightest a surface may get */
  uMaxLuminance: THREE.IUniform<number>;
  /** three live lamps: world position in xyz, reach in metres in w */
  uLampPosition: THREE.IUniform<THREE.Vector4[]>;
  /** the colour carries the intensity, black = off */
  uLampColor: THREE.IUniform<THREE.Color[]>;
}

/** Shader code a scene adds to its baked surfaces. In it `light` is the colour so far. */
export interface SurfaceExtension {
  /** surfaces with the same key share one compiled program */
  key: string;
  uniforms: Record<string, THREE.IUniform>;
  vertexDeclarations?: string;
  /** may move `transformed` and turn `objectNormal`, both in the space of the mesh */
  vertexShape?: string;
  /** runs last in the vertex shader */
  vertexMain?: string;
  declarations?: string;
  /** runs first: `texel` is the texture, `light` what it stands for, before grain and lamp power */
  baked?: string;
  /** runs after the grain and the lamp power, before the live lamps */
  light?: string;
  /** runs last */
  finish?: string;
}

export function createBakedUniforms(): BakedUniforms {
  return {
    uTime: { value: 0 },
    uPower: { value: 1 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uMaxLuminance: { value: 1e4 },
    uLampPosition: {
      value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 1)),
    },
    uLampColor: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) },
  };
}

/** Material for baked light. The textures store sqrt(light / range), so dark tones keep detail. */
export class BakedSurface extends THREE.MeshBasicMaterial {
  private extension?: SurfaceExtension;

  constructor(
    map: THREE.Texture,
    private readonly uniforms: BakedUniforms,
    private readonly range: number,
  ) {
    map.anisotropy = 8;
    super({ map, side: THREE.DoubleSide });
  }

  get extensionUniforms() {
    return this.extension?.uniforms ?? {};
  }

  extend(extension: SurfaceExtension) {
    this.extension = extension;
    this.needsUpdate = true;
  }

  override customProgramCacheKey() {
    return `baked-surface ${this.extension?.key ?? ''}`;
  }

  override onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms) {
    const { extension } = this;
    Object.assign(shader.uniforms, this.uniforms, extension?.uniforms, {
      uRange: { value: this.range },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vPositionWorld;
        varying vec3 vNormalWorld;
        ${extension?.vertexDeclarations ?? ''}`,
      )
      // the basic material leaves the normal out, the live lamps need it
      .replace('#include <beginnormal_vertex>', '')
      .replace(
        '#include <begin_vertex>',
        `vec3 objectNormal = normal;
        #include <begin_vertex>
        ${extension?.vertexShape ?? ''}`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vPositionWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * objectNormal);
        ${extension?.vertexMain ?? ''}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        #include <value_noise>
        varying vec3 vPositionWorld;
        varying vec3 vNormalWorld;
        uniform float uRange, uPower, uMaxLuminance;
        uniform vec3 uTint, uLampColor[${LAMPS}];
        uniform vec4 uLampPosition[${LAMPS}];
        ${extension?.declarations ?? ''}`,
      )
      .replace(
        '#include <map_fragment>',
        surfaceShader
          .replace('// @baked', extension?.baked ?? '')
          .replace('// @light', extension?.light ?? '')
          .replace('// @finish', extension?.finish ?? ''),
      );
  }
}
