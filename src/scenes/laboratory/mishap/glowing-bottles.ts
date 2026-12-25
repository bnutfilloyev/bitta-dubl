import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { MISHAP } from '../cues';
import type { Bottle, Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './glowing-bottles.frag.glsl?raw';
import vertexShader from './glowing-bottles.vert.glsl?raw';

const COLORS = ['#ff1272', '#ff1fa2', '#9a22ff'].map((color) => new THREE.Color(color));

/** Outline of a bottle without its neck. Radius and height are 1, the shoulder stands above. */
const OUTLINE = [
  [0, 0.01],
  [0.96, 0.01],
  [1, 0.05],
  [1, 0.9],
  [0.93, 1],
  [0.62, 1.1],
  [0.4, 1.15],
  [0, 1.16],
].map(([radius, height]) => new THREE.Vector2(radius, height));

/** Every bottle on the shelves lights up from inside when the wave has reached it. */
export class GlowingBottles extends THREE.Mesh<
  THREE.InstancedBufferGeometry,
  THREE.ShaderMaterial
> {
  constructor({ bottles, flask }: Layout, shared: SharedUniforms) {
    const looks = bottles.map((bottle) => lookOf(bottle, flask));
    super(
      instances(new THREE.LatheGeometry(OUTLINE, 18), {
        aFoot: bottles.map(({ position }) => position.toArray()),
        // the light lies around the baked bottle, a little wider than the glass
        aSize: bottles.map(({ radius, height }) => [radius * 1.06, height]),
        aColor: looks.map(({ color }) => color.toArray()),
        aSeed: looks.map(({ seed }) => [seed]),
        aDistance: looks.map(({ distance }) => [distance]),
      }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        uniforms: { ...shared, uWaveRadius: { value: 0 } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.renderOrder = 1;
    this.frustumCulled = false;
  }

  update({ t, wave, isInSight }: Moment) {
    // the light follows a little behind the wave of pink
    this.material.uniforms.uWaveRadius.value = wave * 0.82;
    this.visible = isInSight && t > MISHAP;
  }
}

function lookOf({ position }: Bottle, flask: THREE.Vector3) {
  const color = COLORS[Math.floor(Math.random() * COLORS.length)].clone();
  // the shelf under the blackboard stays darker
  if (position.x < -0.2 && position.z < -6.5) color.multiplyScalar(0.55);
  return {
    color,
    seed: Math.random(),
    // the bottles do not light up all in one row
    distance: position.distanceTo(flask) * 0.92 + Math.random() * 0.7,
  };
}
