import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import type { Car } from '../layout';

const UP = new THREE.Vector3(0, 1, 0);
const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI);

export const PARTS = {
  baked: ['dyn_body', 'dyn_cab', 'dyn_trim'],
  unlit: ['dyn_glass', 'dyn_lamps', 'dyn_wheel'],
};

type CarMesh = THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
const isMesh = (object: THREE.Object3D): object is CarMesh => object instanceof THREE.Mesh;

/** The parts of the car with the given materials. Turns on the spot and rolls its wheels. */
export class CarModel extends THREE.Group {
  private readonly wheels: { wheel: THREE.Group; isLeft: boolean }[];

  constructor(
    { nodes, unlitNodes }: SceneContext,
    private readonly car: Car,
    materials: Record<string, THREE.Material>,
    /** names of baked parts and of materials that are not worth drawing */
    leftOut: string[] = [],
  ) {
    super();
    // a part without baked light has one mesh for each of its materials
    const copyOf = (part: THREE.Group) =>
      part.children
        .filter(isMesh)
        .filter((mesh) => !leftOut.includes(mesh.material.name))
        .map((mesh) => withMaterial(mesh, materials[mesh.material.name]));

    for (const name of PARTS.baked) {
      if (!leftOut.includes(name)) this.add(withMaterial(nodes[name].mesh, materials[name]));
    }
    this.add(...copyOf(unlitNodes.dyn_glass), ...copyOf(unlitNodes.dyn_lamps));
    this.wheels = car.wheels.map(({ hub, isLeft }) => {
      const wheel = new THREE.Group();
      wheel.add(...copyOf(unlitNodes.dyn_wheel));
      wheel.position.copy(hub);
      return { wheel, isLeft };
    });
    this.add(...this.wheels.map(({ wheel }) => wheel));
    this.position.copy(car.position);
  }

  /** Both in radians, `turn` is measured from the baked position. */
  update(turn: number, wheelTurn: number) {
    this.rotation.y = turn;
    for (const { wheel, isLeft } of this.wheels) {
      wheel.quaternion.setFromAxisAngle(this.car.axle, wheelTurn);
      // the model is a left wheel
      if (!isLeft) wheel.quaternion.multiply(HALF_TURN);
    }
  }
}

function withMaterial(mesh: THREE.Mesh, material: THREE.Material) {
  const copy = mesh.clone();
  copy.material = material;
  if (material.transparent) copy.renderOrder = 2;
  return copy;
}
