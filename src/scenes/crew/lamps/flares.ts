import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { instances } from '../../../effects/instances';
import { plateau } from '../../../engine/math';
import type { Vec3 } from '../../../engine/types';
import '../chunks';
import { CHAIRS, MIRROR_CHAIR, sinceStrike } from '../cues';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import fragmentShader from './flares.frag.glsl?raw';
import vertexShader from './flares.vert.glsl?raw';

/** What a flare burns with. The numbers before these are the nine lamps. */
const WORK_LIGHT = CHAIRS;
const RECORD_LAMP = CHAIRS + 1;
const CHARGERS = CHAIRS + 2;
const SOURCES = CHAIRS + 3;

interface Flare {
  place: THREE.Vector3;
  size: number;
  color: Vec3;
  intensity: number;
  source: number;
}

/** The halos of all small lights of the set, in one draw call. */
export class Flares extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(layout: Layout) {
    const flares = listFlares(layout);
    super(
      instances(new THREE.PlaneGeometry(1, 1), {
        aPlace: flares.map(({ place }) => place.toArray()),
        aSize: flares.map(({ size }) => [size]),
        aColor: flares.map(({ color, intensity }) => color.map((channel) => channel * intensity)),
        aSource: flares.map(({ source }) => [source]),
      }),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        defines: { SOURCES },
        uniforms: { uBrightness: { value: new Array<number>(SOURCES).fill(0) } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
    this.renderOrder = 7;
  }

  update({ t, presence, lamps, evening, recordLamp }: Moment) {
    const flash = (lamp: number) => 1 + 1.1 * plateau(sinceStrike(lamp, t), 0.22, 0.36, 0.46, 1.1);
    const brightness = lamps.map((level, i) => level * flash(i));
    brightness[WORK_LIGHT] = evening;
    brightness[RECORD_LAMP] = recordLamp;
    brightness[CHARGERS] = 1;
    this.material.uniforms.uBrightness.value = brightness.map((level) => level * presence);
  }
}

function listFlares({
  chairs,
  mirrorBulbs,
  chargerLights,
  workLight,
  recordLamp,
}: Layout): Flare[] {
  const lamps = chairs.flatMap(({ lamp }, source): Flare[] => {
    const place = lamp.clone().setY(lamp.y - 0.02);
    return [
      { place, size: 0.62, color: [1, 0.62, 0.3], intensity: 0.62, source },
      { place, size: 2.6, color: [1, 0.52, 0.22], intensity: 0.13, source },
    ];
  });
  const mirror = mirrorBulbs.map((place): Flare => ({
    place,
    size: 0.3,
    color: [1, 0.62, 0.32],
    intensity: 0.3,
    source: MIRROR_CHAIR,
  }));
  const chargers = chargerLights.map((place, i): Flare => ({
    place,
    size: 0.02,
    // one radio is still charging
    color: i === 2 ? [1, 0.35, 0.12] : [0.15, 1, 0.12],
    intensity: 2.2,
    source: CHARGERS,
  }));
  return [
    ...lamps,
    {
      place: workLight.clone().add(new THREE.Vector3(-0.1, 0, -0.1)),
      size: 1.6,
      color: [1, 0.55, 0.22],
      intensity: 0.16,
      source: WORK_LIGHT,
    },
    ...mirror,
    {
      place: recordLamp,
      size: 0.055,
      color: [1, 0.05, 0.03],
      intensity: 6,
      source: RECORD_LAMP,
    },
    {
      place: recordLamp,
      size: 0.26,
      color: [1, 0.06, 0.03],
      intensity: 0.75,
      source: RECORD_LAMP,
    },
    ...chargers,
  ];
}
