import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { lerp } from '../../../engine/math';
import '../chunks';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import vertexShader from '../object-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './desk-reflection.frag.glsl?raw';

/** Just above the baked desk, otherwise the two surfaces flicker. */
const LIFT = 0.0012;
const MARGIN = 0.02;

/** The four screens mirrored in the varnish of the desk. */
export class DeskReflection extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  private readonly colors: THREE.Color[];

  constructor({ desk, tubes }: Layout, shared: SharedUniforms) {
    const { center, width, depth } = desk;
    const screens = tubes.map((tube) => ({
      center: tube.center,
      right: tube.right,
      facing: tube.facing,
      halfSize: new THREE.Vector2(tube.width / 2, tube.height / 2),
      color: new THREE.Color(),
    }));
    super(
      new THREE.PlaneGeometry(width - MARGIN, depth - MARGIN)
        .rotateX(-Math.PI / 2)
        .translate(center.x, center.y + LIFT, center.z),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        uniforms: { ...shared, uScreens: { value: screens } },
        vertexShader,
        fragmentShader,
      }),
    );
    this.colors = screens.map(({ color }) => color);
    this.renderOrder = 3;
  }

  update({ tubes, ignition, escape, presence }: Moment) {
    const [heartbeat, chalk, forest, fire] = this.colors;
    heartbeat.setRGB(0.1, 0.42, 0.28).multiplyScalar(tubes[0].light * presence);
    chalk.setRGB(0.24, 0.26, 0.27).multiplyScalar(tubes[1].light * presence);
    forest.setRGB(0.34, 0.4, 0.38).multiplyScalar(tubes[2].light * presence);
    fire
      .setRGB(lerp(0.7, 1.9, ignition), lerp(0.8, 0.52, ignition), lerp(0.9, 0.07, ignition))
      .multiplyScalar(tubes[3].light * (1 + escape) * presence);
    this.visible = tubes.some(({ light }) => light > 0.01);
  }
}
