import * as THREE from 'three';
import '../shaders/chunks';
import vertexShader from '../shaders/dust.vert.glsl?raw';
import { LightPoints } from './light-points';
import { scatteredPoints } from './points';

/** The part of the room where the motes catch the light. */
interface LightCone {
  from: THREE.Vector3;
  to: THREE.Vector3;
  startRadius: number;
  endRadius: number;
}

interface DustOptions {
  center: THREE.Vector3;
  size: THREE.Vector3;
  count: number;
  color: THREE.ColorRepresentation;
  cone?: LightCone;
  /** brightness outside the cone */
  ambient: number;
  pointSize: number;
  /** the draught in metres per second, slow if left out. A mote moves at 0.24 to 0.84 of it */
  drift?: THREE.Vector3;
}

const NO_CONE: LightCone = {
  from: new THREE.Vector3(),
  to: new THREE.Vector3(0, 1, 0),
  startRadius: 0,
  endRadius: 0,
};

/** Motes that drift through a box and light up inside a cone of light. */
export class Dust extends LightPoints {
  constructor(options: DustOptions) {
    const { center, size, count, color, cone = NO_CONE, ambient, pointSize } = options;
    const { drift = new THREE.Vector3(0.05, 0.03, 0.02) } = options;
    super(scatteredPoints(count), vertexShader, {
      uColor: { value: new THREE.Color(color) },
      uIntensity: { value: 0 },
      uTime: { value: 0 },
      uCenter: { value: center },
      uSize: { value: size },
      uDrift: { value: drift },
      uPointSize: { value: pointSize },
      uAmbient: { value: ambient },
      uConeFrom: { value: cone.from },
      uConeTo: { value: cone.to },
      uConeRadius: { value: new THREE.Vector2(cone.startRadius, cone.endRadius) },
    });
  }

  update(level: number, time: number) {
    this.material.uniforms.uIntensity.value = level;
    this.material.uniforms.uTime.value = time;
    this.visible = level > 0.004;
  }
}
