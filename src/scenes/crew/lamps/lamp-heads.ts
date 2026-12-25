import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import type { Quality } from '../../../engine/types';
import '../chunks';
import { MIRROR_CHAIR } from '../cues';
import type { Layout } from '../layout';
import type { SharedUniforms } from '../shared-uniforms';
import { lampHeadShape, MATERIALS, mirrorBulbShape } from './lamp-head-shape';
import fragmentShader from './lamp-heads.frag.glsl?raw';
import vertexShader from './lamp-heads.vert.glsl?raw';
import { PIPE_HEIGHT, type SwingingLamps } from './swinging-lamps';

/** The nine lamps over the chairs, and the bulbs around the mirror, which burn with one of them. */
export function createLampHeads(
  { chairs, mirrorBulbs }: Layout,
  { swing }: SwingingLamps,
  shared: SharedUniforms,
  tier: Quality['tier'],
) {
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    defines: { ...MATERIALS, PIPE_HEIGHT },
    uniforms: { ...shared, uSwing: { value: swing } },
    vertexShader,
    fragmentShader,
  });
  const heads = instances(lampHeadShape(tier === 'low' ? 28 : 44), {
    aPlace: chairs.map(({ lamp }) => lamp.toArray()),
    aLamp: chairs.map((_, i) => [i]),
    aHangs: chairs.map(() => [1]),
  });
  const bulbs = instances(mirrorBulbShape(), {
    aPlace: mirrorBulbs.map((bulb) => bulb.toArray()),
    aLamp: mirrorBulbs.map(() => [MIRROR_CHAIR]),
    aHangs: mirrorBulbs.map(() => [0]),
  });
  return [heads, bulbs].map((geometry) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  });
}
