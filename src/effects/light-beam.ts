import * as THREE from 'three';
import '../shaders/chunks';
import fragmentShader from '../shaders/light-beam.frag.glsl?raw';
import vertexShader from '../shaders/light-beam.vert.glsl?raw';
import { ADDITIVE } from './blending';

const UP = new THREE.Vector3(0, 1, 0);

interface LightBeamOptions {
  from: THREE.Vector3;
  to: THREE.Vector3;
  startRadius: number;
  endRadius: number;
  color: THREE.ColorRepresentation;
  intensity: number;
  /** 0 = even light, 1 = all smoke */
  smoke?: number;
  /** how fast the light thins out along the way */
  fade?: number;
}

/** A shaft of light in smoky air: a soft-edged cone drawn on top of the picture. */
export class LightBeam extends THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial> {
  private readonly intensity: number;

  constructor(options: LightBeamOptions) {
    const { from, to, startRadius, endRadius, color, intensity, smoke = 0.8, fade = 1.2 } = options;
    const direction = to.clone().sub(from);
    const length = direction.length();
    super(
      new THREE.CylinderGeometry(endRadius, startRadius, length, 48, 24, true).translate(
        0,
        length / 2,
        0,
      ),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: 0 },
          uTime: { value: 0 },
          uLength: { value: length },
          uSmoke: { value: smoke },
          uFade: { value: fade },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.intensity = intensity;
    this.position.copy(from);
    this.quaternion.setFromUnitVectors(UP, direction.normalize());
    this.renderOrder = 5;
    this.frustumCulled = false;
  }

  get color() {
    return this.material.uniforms.uColor.value as THREE.Color;
  }

  update(level: number, time: number) {
    this.material.uniforms.uIntensity.value = level * this.intensity;
    this.material.uniforms.uTime.value = time;
    this.visible = level > 0.004;
  }
}
