import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './pipe-bubbles.frag.glsl?raw';
import vertexShader from './pipe-bubbles.vert.glsl?raw';

/** Pieces of the pipe with the same length, to find a place on it quickly. */
const PIECES = 500;

/** Small bubbles that ride through the pipe with the potion. */
export class PipeBubbles extends THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  private readonly stops: THREE.Vector3[];
  private readonly placement = new THREE.Matrix4();
  private readonly center = new THREE.Vector3();

  constructor(pipe: THREE.Curve<THREE.Vector3>, shared: SharedUniforms, count: number) {
    super(
      new THREE.IcosahedronGeometry(1, 2),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...shared },
        vertexShader,
        fragmentShader,
      }),
      count,
    );
    this.stops = pipe.getSpacedPoints(PIECES);
    this.renderOrder = 3;
    this.frustumCulled = false;
  }

  /** `filled` is the share of the pipe with potion in it, `travelled` counts whole trips. */
  update(filled: number, travelled: number) {
    for (let i = 0; i < this.count; i++) {
      const along = (i / this.count + travelled) % 1;
      const radius = along < filled ? radiusOf(i) : 0;
      this.placement.makeScale(radius, radius, radius).setPosition(this.centerAt(along));
      this.setMatrixAt(i, this.placement);
    }
    this.instanceMatrix.needsUpdate = true;
  }

  private centerAt(along: number) {
    // the trip ends one piece before the outlet
    const stop = along * (PIECES - 1);
    const i = Math.floor(stop);
    return this.center.lerpVectors(this.stops[i], this.stops[i + 1], stop - i);
  }
}

/** Large and small ones in a mixed order, 1.7 to 3.6 mm. */
const radiusOf = (i: number) => 0.0017 + (0.0021 * ((i * 37) % 11)) / 11;
