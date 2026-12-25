import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { BakedSurface, type BakedUniforms } from './baked-surface';
import { download, setUrl } from './files';
import { isHalfEnoughOnPhone } from './phone-textures';
import { isPhone } from './quality';
import { fromBlender } from './ring';
import type { Quality, SetInfo, SetNode, Vec3 } from './types';

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

export interface BakedSet {
  info: SetInfo;
  root: THREE.Group;
  nodes: Record<string, SetNode>;
  /** parts without baked light */
  unlitNodes: Record<string, THREE.Group>;
  /** named points from the Blender script, in set space */
  anchors: Record<string, THREE.Vector3>;
}

/** Loads a texture of a set, for a phone at half size where that is enough. */
export async function loadTexture(id: string, name: string, suffix: Quality['textureSuffix']) {
  const half = !suffix && isPhone() && isHalfEnoughOnPhone(id, name);
  const file = hasEnding(name) ? name : `${name}${half ? '_m' : suffix}.webp`;
  const image = await createImageBitmap(await download(setUrl(id, file)), {
    imageOrientation: 'none',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  });
  const texture = new THREE.Texture(image);
  texture.name = `${id}/${name}`;
  texture.flipY = false;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  // the graphics card has its own copy after the first upload
  texture.onUpdate = () => {
    image.close();
    texture.onUpdate = null;
  };
  return texture;
}

const hasEnding = (name: string) => name.includes('.');

/** Loads a set: its description, geometry and one texture for each baked part. */
export async function loadSet(
  id: string,
  uniforms: BakedUniforms,
  suffix: Quality['textureSuffix'],
  geometry: 'scene.glb' | 'far.glb' = 'scene.glb',
): Promise<BakedSet> {
  const info = JSON.parse(await (await download(setUrl(id, 'set.json'))).text()) as SetInfo;
  const parts = Object.entries(info.nodes);
  const [scene, ...textures] = await Promise.all([
    loadGeometry(setUrl(id, geometry)),
    ...parts.map(([name, { range }]) =>
      range === undefined ? undefined : loadTexture(id, name, suffix),
    ),
  ]);

  const root = new THREE.Group();
  const nodes: Record<string, SetNode> = {};
  const unlitNodes: Record<string, THREE.Group> = {};
  parts.forEach(([name, { range = 0, pivot }], i) => {
    const { node, meshes } = takePart(scene, name, pivot);
    root.add(node);
    const texture = textures[i];
    if (!texture) {
      unlitNodes[name] = node;
      return;
    }
    if (meshes.length !== 1) throw new Error(`${id}/${geometry} has no part "${name}"`);
    const mesh = Object.assign(meshes[0], { material: new BakedSurface(texture, uniforms, range) });
    nodes[name] = Object.assign(node, { mesh });
  });
  const anchors = Object.fromEntries(
    Object.entries(info.anchors).map(([name, point]) => [name, fromBlender(point)]),
  );
  return { info, root, nodes, unlitNodes, anchors };
}

export async function loadGeometry(url: string) {
  const { scene } = await gltf.parseAsync(await (await download(url)).arrayBuffer(), '');
  return scene;
}

const isMesh = (object: THREE.Object3D): object is THREE.Mesh => object instanceof THREE.Mesh;

/** Moves a part out of the model to a group that turns around its pivot. */
function takePart(model: THREE.Object3D, name: string, pivot: Vec3 = [0, 0, 0]) {
  const node = Object.assign(new THREE.Group(), { name });
  node.position.copy(fromBlender(pivot));
  // a part with several materials arrives as several meshes
  const meshes: THREE.Mesh[] = [];
  model.getObjectByName(name)?.traverse((object) => {
    if (isMesh(object)) meshes.push(object);
  });
  for (const mesh of meshes) node.attach(mesh);
  return { node, meshes };
}
