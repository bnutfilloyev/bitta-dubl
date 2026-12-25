import * as THREE from 'three';
import { loadGeometry, loadTexture } from '../engine/baked-set';
import { BakedSurface, createBakedUniforms } from '../engine/baked-surface';
import { download, setUrl } from '../engine/files';
import { fromBlender } from '../engine/ring';
import type { Vec3 } from '../engine/types';

/** cap.json: what set.json says about a part, but for a single thing that has no set. */
interface CapInfo {
  /** the light that is white in the texture */
  range: number;
  pivot: Vec3;
}

/** The skullcap that was left on the seat. */
export class Cap extends THREE.Group {
  private readonly uniforms = createBakedUniforms();

  static async load(seat: THREE.Vector3) {
    const [model, texture, info] = await Promise.all([
      loadGeometry(setUrl('finale', 'cap.glb')),
      loadTexture('finale', 'cap.webp', ''),
      download(setUrl('finale', 'cap.json')).then((file) => file.text()),
    ]);
    return new Cap(model, texture, JSON.parse(info) as CapInfo, seat);
  }

  private constructor(
    model: THREE.Group,
    texture: THREE.Texture,
    { range, pivot }: CapInfo,
    seat: THREE.Vector3,
  ) {
    super();
    const surface = new BakedSurface(texture, this.uniforms, range);
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) object.material = surface;
    });
    model.position.sub(fromBlender(pivot));
    const { min } = new THREE.Box3().setFromObject(model);
    this.add(model);
    // the rim sinks a little into the canvas of the seat
    this.position.set(seat.x, seat.y - min.y - 0.006, seat.z - 0.02);
    this.rotation.y = 0.5;
  }

  update(power: number, time: number) {
    this.uniforms.uPower.value = power;
    // the cloth of the seat still moves a little
    this.rotation.z = Math.sin(time * 0.6) * 0.006;
  }
}
