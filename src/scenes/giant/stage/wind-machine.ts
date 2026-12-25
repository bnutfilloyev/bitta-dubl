import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './propeller-blur.frag.glsl?raw';
import vertexShader from './propeller-blur.vert.glsl?raw';

/** The propeller of the wind machine, and a disc for the blur of its blades. */
export class WindMachine extends THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial> {
  private readonly propeller: THREE.Object3D;
  private readonly axis: THREE.Vector3;

  constructor({ nodes, anchors, info }: SceneContext, shared: SharedUniforms) {
    super(
      new THREE.CircleGeometry(info.extra.fan_radius as number, 48),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: shared,
        vertexShader,
        fragmentShader,
      }),
    );
    this.propeller = nodes.dyn_fan;
    this.axis = anchors.fan_axis.clone().normalize();
    this.position.copy(anchors.fan);
    this.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.axis);
    this.renderOrder = 3;
  }

  /** Scrolling forwards turns it faster. */
  update({ t, time }: Moment) {
    this.propeller.quaternion.setFromAxisAngle(this.axis, time * 11 + t * 30);
  }
}
