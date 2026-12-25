import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import fragmentShader from '../../../shaders/vertex-color.frag.glsl?raw';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { STAR_HITS } from '../wave';
import vertexShader from './confetti.vert.glsl?raw';

/** Just above the bumps of the baked ground. */
const GROUND = 0.088;

/** Green and gold paper: an endless fall that the scroll lets in, and pieces that have landed. */
export class Confetti extends THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  constructor(
    { anchors, quality: { particles } }: SceneContext,
    { uTime, uFilmTime }: SharedUniforms,
  ) {
    const falling = Math.round(820 * particles);
    const landed = Math.round(300 * particles);
    super(
      instances(new THREE.PlaneGeometry(2, 1.24), {
        aSeed: Array.from({ length: falling + landed }, fourRandoms),
        aPlace: [
          ...Array.from({ length: falling }, placeInAir),
          ...Array.from({ length: landed }, () => placeOnGround(anchors.desk, anchors.chair)),
        ],
      }),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: {
          uTime,
          uFilmTime,
          uLivePower: { value: 0 },
          uSpotlight: { value: 0 },
          uSpotlightTarget: { value: anchors.chair },
          uBottom: { value: 0 },
          uTop: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.frustumCulled = false;
  }

  update({ t, confetti, spotlight, livePower, presence }: Moment) {
    const { uniforms } = this.material;
    this.visible = t > STAR_HITS && presence > 0.01;
    uniforms.uBottom.value = confetti.bottom;
    uniforms.uTop.value = confetti.top;
    uniforms.uSpotlight.value = spotlight;
    uniforms.uLivePower.value = livePower;
  }
}

const randomIn = (from: number, to: number) => lerp(from, to, Math.random());

const fourRandoms = () => Array.from({ length: 4 }, Math.random);

const placeInAir = () => [randomIn(-4.6, 5.6), 0, randomIn(-10.2, -2.2), 0];

/** Not inside the desk or under the foot of the chair. */
function placeOnGround(desk: THREE.Vector3, chair: THREE.Vector3): number[] {
  const x = randomIn(-2.2, 4.6);
  const z = randomIn(-8.6, -3.2);
  const isTaken =
    Math.hypot(x - desk.x, z - desk.z) < 1.05 || Math.hypot(x - chair.x, z - chair.z) < 0.5;
  return isTaken ? placeOnGround(desk, chair) : [x, GROUND, z, 1];
}
