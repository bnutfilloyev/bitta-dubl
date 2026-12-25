import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { followCanvasHeight } from '../../../effects/points';
import '../chunks';
import type { Moment } from '../moment';
import { CATCHES_AT, LIGHTING_ORDER } from './schedule';
import fragmentShader from './sparks.frag.glsl?raw';
import vertexShader from './sparks.vert.glsl?raw';

/** Sparks that leave a lantern as it catches and settle on their part of the dial's rim. */
export class Sparks extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(lanterns: THREE.Vector3[], dialCenter: THREE.Vector3, perLantern: number) {
    super(
      sparkGeometry(lanterns, dialCenter, perLantern),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: {
          uFilmTime: { value: 0 },
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uCanvasHeight: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 8;
    followCanvasHeight(this);
  }

  update({ t, time, presence }: Moment) {
    const { uniforms } = this.material;
    uniforms.uFilmTime.value = t;
    uniforms.uTime.value = time;
    uniforms.uIntensity.value = presence;
  }
}

function sparkGeometry(lanterns: THREE.Vector3[], dialCenter: THREE.Vector3, perLantern: number) {
  const from: THREE.Vector3[] = [];
  const goals: THREE.Vector3[] = [];
  const starts: number[] = [];
  const seeds: number[] = [];
  LIGHTING_ORDER.forEach((lantern, place) => {
    for (let i = 0; i < perLantern; i++) {
      // the first lantern warms the first seventh of the rim, counter-clockwise from the top
      const angle = Math.PI / 2 + ((place + Math.random()) / LIGHTING_ORDER.length) * Math.PI * 2;
      const radius = 2.36 + 0.12 * Math.random();
      const onRim = new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), 0.12);
      from.push(lanterns[lantern]);
      goals.push(onRim.add(dialCenter));
      starts.push(CATCHES_AT[lantern]);
      seeds.push(Math.random(), Math.random(), Math.random());
    }
  });
  const goalValues = goals.flatMap((goal) => goal.toArray());
  return new THREE.BufferGeometry()
    .setFromPoints(from)
    .setAttribute('aGoal', new THREE.Float32BufferAttribute(goalValues, 3))
    .setAttribute('aStart', new THREE.Float32BufferAttribute(starts, 1))
    .setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 3));
}
