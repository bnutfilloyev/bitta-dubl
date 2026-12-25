import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../../engine/math';
import { seededRandom } from '../../../engine/random';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { banked } from '../flight/banked';
import type { Sunlight } from '../light/sunlight';
import type { Moment } from '../moment';
import { FlockRoute, leaderAt } from './flock-route';
import paperFragment from './paper.frag.glsl?raw';
import paperVertex from './paper.vert.glsl?raw';
import { planeShape } from './plane-shape';
import shadowFragment from './shadow.frag.glsl?raw';
import shadowVertex from './shadow.vert.glsl?raw';

/** What makes a plane differ from the others. All but `phase` are 0..1. */
interface PlaneTraits {
  /** place in the flock, 0 = the leader */
  delay: number;
  /** in radians */
  phase: number;
  /** distance from the middle of the flock */
  offCenter: number;
  /** how much it feels the scroll */
  lightness: number;
  size: number;
  /** picks plain or lined paper */
  paper: number;
}

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

// used anew for every plane in every frame
const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const direction = new THREE.Vector3();
const sideways = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3();

/** Red and white paper planes that pour in with the sun and fly past the camera. */
export class PaperFlock extends THREE.Group {
  private readonly traits: PlaneTraits[];
  private readonly route = new FlockRoute();
  private readonly planes: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor({ quality }: SceneContext, { uniforms }: Sunlight) {
    super();
    this.traits = createTraits(Math.max(60, Math.round(140 * quality.particles)));
    const count = this.traits.length;
    const shape = planeShape();
    // two of five planes are red
    const papers = this.traits.flatMap(({ paper }, i) => [i % 5 < 2 ? 1 : 0, paper]);
    shape.setAttribute('aPaper', new THREE.InstancedBufferAttribute(new Float32Array(papers), 2));
    this.planes = new THREE.InstancedMesh(
      shape,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...uniforms, uPower: { value: 0 } },
        vertexShader: paperVertex,
        fragmentShader: paperFragment,
      }),
      count,
    );
    this.planes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.planes.renderOrder = 1;

    const shadows = new THREE.InstancedMesh(
      shape,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms,
        vertexShader: shadowVertex,
        fragmentShader: shadowFragment,
      }),
      count,
    );
    shadows.instanceMatrix = this.planes.instanceMatrix;
    shadows.renderOrder = 2;
    this.planes.frustumCulled = false;
    shadows.frustumCulled = false;
    this.add(this.planes, shadows);
  }

  update(moment: Moment) {
    const { t, velocity, presence, power } = moment;
    const leader = leaderAt(t);
    this.visible = leader > 0.001 && presence > 0.01;
    if (!this.visible) return;
    this.planes.material.uniforms.uPower.value = power * lerp(0.4, 1, presence);

    const push = clamp(velocity, -2, 2) * 0.007;
    this.traits.forEach((plane, i) => {
      const share = leader - plane.delay * 0.33 + push * (0.4 + plane.lightness);
      const isOnItsWay = share > 0 && share < 0.999;
      this.planes.setMatrixAt(i, isOnItsWay ? this.fly(plane, share, moment) : HIDDEN);
    });
    this.planes.instanceMatrix.needsUpdate = true;
  }

  /** `share` is how far the plane has come, 0..1. */
  private fly(plane: PlaneTraits, share: number, { time, eye }: Moment) {
    const { phase, offCenter, size } = plane;
    const bank = this.route.follow(share, place, direction);

    // the flock opens up behind the windows, and its planes circle around each other
    const angle = phase + share * 9 + Math.sin(time * 0.6 + phase) * 0.25;
    const distance = offCenter * lerp(0.4, 1.05, smoothstep(0.2, 0.42, share));
    sideways.crossVectors(direction, UP).normalize();
    place.addScaledVector(sideways, Math.cos(angle) * distance);
    place.y += Math.sin(angle) * distance * 0.55 + Math.sin(time * 1.7 + phase * 3) * 0.02;

    direction.y += 0.24 * Math.sin(share * 34 + phase) + 0.04 * Math.sin(time * 2.1 + phase * 5);
    direction.addScaledVector(sideways, 0.34 * Math.sin(share * 27 + phase * 2)).normalize();
    const roll = 0.85 * Math.sin(share * 31 + phase * 3) + 0.1 * Math.sin(time * 2.6 + size * 20);
    banked(direction, bank + roll, rotation);

    // right in front of the lens a plane would fill the picture
    const length =
      lerp(0.19, 0.33, size * size) *
      smoothstep(0, 0.03, share) *
      (1 - smoothstep(0.97, 0.999, share)) *
      smoothstep(0.3, 0.95, place.distanceTo(eye));
    return matrix.compose(place, rotation, scale.setScalar(length));
  }
}

function createTraits(count: number): PlaneTraits[] {
  const random = seededRandom(7);
  return Array.from({ length: count }, () => ({
    delay: random(),
    phase: random() * Math.PI * 2,
    offCenter: Math.sqrt(random()),
    lightness: random(),
    size: random(),
    paper: random(),
  }));
}
