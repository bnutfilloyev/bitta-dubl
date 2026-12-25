import * as THREE from 'three';
import { BakedSurface } from './baked-surface';

/** Milliseconds of work before the next frame gets its turn. */
const SLICE_MS = 3;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const isDrawable = (object: THREE.Object3D): object is THREE.Mesh | THREE.Points =>
  object instanceof THREE.Mesh || object instanceof THREE.Points;

function materialsOf(object: THREE.Object3D): THREE.Material[] {
  return isDrawable(object) ? [object.material].flat() : [];
}

function uniformsOf(material: THREE.Material): Record<string, THREE.IUniform> {
  if (material instanceof THREE.ShaderMaterial) return material.uniforms;
  return material instanceof BakedSurface ? material.extensionUniforms : {};
}

/** Every texture that the materials of a group use, in their own fields or in uniforms. */
function texturesOf(group: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  const collect = (value: unknown) => {
    if (!(value instanceof THREE.Texture)) return;
    const texture = value as THREE.Texture;
    if (texture.image && !texture.isRenderTargetTexture) textures.add(texture);
  };
  group.traverse((object) => {
    for (const material of materialsOf(object)) {
      Object.values(material).forEach(collect);
      Object.values(uniformsOf(material)).forEach((uniform) => collect(uniform.value));
    }
  });
  return textures;
}

/** Frees everything a group holds on the graphics card. */
export function disposeGroup(group: THREE.Object3D) {
  for (const texture of texturesOf(group)) texture.dispose();
  group.traverse((object) => {
    if (!isDrawable(object)) return;
    object.geometry.dispose();
    materialsOf(object).forEach((material) => material.dispose());
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  group.clear();
}

/**
 * Prepares groups for the graphics card before they are first seen, a few milliseconds per frame,
 * so that the film does not stutter when a new set comes into view.
 */
export class GpuWarmup {
  private running = 0;
  /** A tiny target of the film's own kind: three.js compiles shaders per kind of target. */
  private readonly target: THREE.WebGLRenderTarget;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.Camera,
    filmBuffer: THREE.WebGLRenderTarget,
  ) {
    this.target = filmBuffer.clone();
    this.target.setSize(16, 16);
  }

  get busy() {
    return this.running > 0;
  }

  async prepare(group: THREE.Object3D) {
    this.running++;
    try {
      await this.compileShaders(group);
      for (const texture of texturesOf(group)) {
        await nextFrame();
        this.renderer.initTexture(texture);
      }
      await this.uploadGeometry(group);
    } finally {
      this.running--;
    }
  }

  private async compileShaders(group: THREE.Object3D) {
    this.renderer.setRenderTarget(this.target);
    const compiled = this.renderer.compileAsync(group, this.camera, this.scene);
    this.renderer.setRenderTarget(null);
    await compiled;
  }

  private async uploadGeometry(group: THREE.Object3D) {
    const objects: THREE.Object3D[] = [];
    group.traverse((object) => {
      if (isDrawable(object)) objects.push(object);
    });
    await nextFrame();
    let started = performance.now();
    for (const object of objects) {
      this.drawOnce(object);
      if (performance.now() - started > SLICE_MS) {
        await nextFrame();
        started = performance.now();
      }
    }
  }

  private drawOnce(object: THREE.Object3D) {
    const { visible, frustumCulled } = object;
    object.visible = true;
    object.frustumCulled = false;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(object, this.camera);
    this.renderer.setRenderTarget(null);
    object.visible = visible;
    object.frustumCulled = frustumCulled;
  }
}
