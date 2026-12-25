import * as THREE from 'three';
import type { Layout } from '../layout';
import type { Moment } from '../moment';

/** The strip of light around the turntable, and what the wet floor mirrors of it. */
export class TurntableEdge extends THREE.Group {
  private readonly strip = new THREE.MeshBasicMaterial();
  private readonly reflection = new THREE.MeshBasicMaterial();

  constructor({ car, turntable }: Layout) {
    super();
    const radius = turntable.radius - 0.008;
    const geometry = new THREE.CylinderGeometry(radius, radius, 0.01, 180, 1, true);
    const strip = new THREE.Mesh(geometry, this.strip);
    strip.position.y = 0.022;
    const reflection = new THREE.Mesh(geometry, this.reflection);
    reflection.position.y = -0.03;
    this.add(strip, reflection);
    this.position.set(car.position.x, 0, car.position.z);
  }

  update({ power, drive }: Moment) {
    this.strip.color.setRGB(1, 0.62, 0.28).multiplyScalar(power * (1.5 + 0.5 * drive));
    this.reflection.color.copy(this.strip.color).multiplyScalar(0.3);
  }
}
