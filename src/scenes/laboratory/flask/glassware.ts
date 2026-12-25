import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { PREMULTIPLIED } from '../../../effects/blending';
import type { SceneContext } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import setSpaceVertex from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './glass.frag.glsl?raw';

/** The flask and all other glass on the bench. It reflects a picture of the room. */
export class Glassware {
  private readonly uniforms;

  constructor(context: SceneContext, { flask, heart }: Layout, shared: SharedUniforms) {
    const room: THREE.IUniform<THREE.Texture | null> = { value: null };
    void context.loadBuffer('env.hdr').then((buffer) => {
      room.value = panorama(buffer);
    });
    this.uniforms = {
      ...shared,
      uRoom: room,
      uFlask: { value: flask },
      uHeart: { value: heart },
      uLamps: { value: 0 },
      uPotionLight: { value: 0 },
      uHeartLight: { value: 0 },
    };
    const { dyn_flask, dyn_glass } = context.unlitNodes;
    glaze(dyn_flask, { ...this.uniforms, uRim: { value: 1 }, uMirror: { value: 2.3 } });
    glaze(dyn_glass, { ...this.uniforms, uRim: { value: 0.8 }, uMirror: { value: 1.9 } });
  }

  update({ presence, power, rise, breath, heart, burst }: Moment) {
    const { uLamps, uPotionLight, uHeartLight } = this.uniforms;
    uLamps.value = Math.min(power, 1.6) * (0.25 + 0.75 * presence);
    uPotionLight.value = (0.55 + 0.6 * rise) * breath * presence;
    uHeartLight.value = heart * (1 - burst) * presence;
  }
}

function glaze(part: THREE.Group, uniforms: Record<string, THREE.IUniform>) {
  const glass = new THREE.ShaderMaterial({
    ...PREMULTIPLIED,
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: setSpaceVertex,
    fragmentShader,
  });
  for (const mesh of part.children) {
    if (!(mesh instanceof THREE.Mesh)) continue;
    mesh.material = glass;
    mesh.renderOrder = 4;
    mesh.frustumCulled = false;
  }
}

/** The room all around, in linear light. */
function panorama(buffer: ArrayBuffer) {
  const { data, width, height, type } = new HDRLoader().parse(buffer);
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, type);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.flipY = true;
  texture.needsUpdate = true;
  return texture;
}
