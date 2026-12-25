import * as THREE from 'three';
import { disposeGroup } from '../../engine/gpu';

/** Meshes that are drawn into a texture of their own instead of the film. */
export class OffscreenPass {
  private readonly scene = new THREE.Scene();
  /** The shaders place the corners themselves. */
  private readonly camera = new THREE.Camera();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly target: THREE.WebGLRenderTarget,
    ...meshes: THREE.Mesh[]
  ) {
    for (const mesh of meshes) mesh.frustumCulled = false;
    this.scene.add(...meshes);
    // GpuWarmup sees only the set itself, and a shader that is compiled on first use stops the film
    this.onTarget(() => renderer.compile(this.scene, this.camera));
  }

  get texture() {
    return this.target.texture;
  }

  render() {
    this.onTarget(() => this.renderer.render(this.scene, this.camera));
  }

  dispose() {
    this.target.dispose();
    disposeGroup(this.scene);
  }

  private onTarget(work: () => void) {
    const { renderer } = this;
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    work();
    renderer.setRenderTarget(before);
  }
}
