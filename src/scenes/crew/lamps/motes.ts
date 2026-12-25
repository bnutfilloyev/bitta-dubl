import * as THREE from 'three';
import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import { lerp } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import '../chunks';
import { CHAIRS } from '../cues';
import type { Chair, Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './motes.vert.glsl?raw';

/** Dust in the air. Nine of ten motes hang under a lamp and light up with it. */
export class Motes extends LightPoints {
  constructor({ chairs }: Layout, shared: SharedUniforms, quality: Quality) {
    const rows = Array.from({ length: Math.round(2200 * quality.particles) }, (_, i) => {
      const lamp = i % (CHAIRS + 1);
      const place = lamp < CHAIRS ? underLamp(chairs[lamp]) : anywhere();
      return [...place.toArray(), lamp, Math.random()];
    });
    super(
      interleavedPoints(new Float32Array(rows.flat()), { position: 3, aLamp: 1, aSeed: 1 }),
      vertexShader,
      { ...shared, uIntensity: { value: 0 } },
    );
  }

  update({ presence, groupPicture }: Moment) {
    this.material.uniforms.uIntensity.value = presence * lerp(0.55, 0.8, groupPicture);
  }
}

/** A random place in the light between a bulb and the floor, more of them near the floor. */
function underLamp({ lamp, seat }: Chair) {
  const depth = Math.random() ** 0.55;
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.sqrt(Math.random()) * lerp(0.12, 1.15, depth);
  const axis = lamp.clone().sub(seat).normalize();
  const right = new THREE.Vector3(axis.y, -axis.x, 0).normalize();
  const forward = new THREE.Vector3().crossVectors(axis, right);
  const place = lamp
    .clone()
    .addScaledVector(axis, (-depth * lamp.y) / axis.y)
    .addScaledVector(right, radius * Math.cos(angle))
    .addScaledVector(forward, radius * Math.sin(angle));
  return place.setY(Math.max(0.05, place.y));
}

const anywhere = () =>
  new THREE.Vector3((Math.random() - 0.5) * 11, Math.random() * 3, 2 - Math.random() * 11);
