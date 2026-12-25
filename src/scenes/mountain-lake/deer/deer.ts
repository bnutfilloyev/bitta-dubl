import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { approach, smoothstep } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './deer.frag.glsl?raw';
import vertexShader from './deer.vert.glsl?raw';

/** Rates at which the deer flees and comes back, for `approach`. */
const FLEES = 7;
const RETURNS = 0.45;

/** At dawn a deer drinks at the far shore and lifts its head. Fast scrolling scares it away. */
export class Deer extends THREE.Group {
  private readonly halo: Glow;
  private readonly pose = {
    uPresence: { value: 0 },
    uHeadDown: { value: 0 },
    uHeadTurn: { value: 0 },
  };
  /** 0..1, 0 = it has fled */
  private trust = 1;

  constructor({ nodes, anchors, info }: SceneContext, shared: SharedUniforms) {
    super();
    const { mesh } = nodes.dyn_deer;
    // the baked mesh lends its shape and texture, but it cannot fade or bend its neck
    nodes.dyn_deer.visible = false;
    const uniforms = {
      ...shared,
      ...this.pose,
      uTexture: { value: mesh.material.map },
      uRange: { value: info.nodes.dyn_deer.range },
      uMeshToDeer: { value: mesh.matrix },
      uDeer: { value: anchors.deer },
    };
    const createMesh = (isReflection: boolean) => {
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: !isReflection,
        side: THREE.DoubleSide,
        defines: isReflection ? { IS_REFLECTION: '' } : {},
        uniforms,
        vertexShader,
        fragmentShader,
      });
      const deer = new THREE.Mesh(mesh.geometry, material);
      deer.renderOrder = isReflection ? 2 : 3;
      deer.frustumCulled = false;
      return deer;
    };
    this.halo = new Glow(
      anchors.deer.clone().add(new THREE.Vector3(0.05, 0.34, -0.25)),
      1.9,
      '#ffc0a6',
      0.2,
    );
    this.halo.renderOrder = 3;
    this.add(createMesh(false), createMesh(true), this.halo);
  }

  update({ deer, velocity, dt, time, presence }: Moment) {
    const calm = 1 - smoothstep(0.55, 1.15, Math.abs(velocity));
    this.trust += (calm - this.trust) * approach(calm < this.trust ? FLEES : RETURNS, dt);

    const shown = this.trust * deer.presence;
    this.pose.uPresence.value = shown;
    this.pose.uHeadDown.value = deer.headDown + 0.05 * Math.sin(time * 0.7);
    this.pose.uHeadTurn.value = deer.headTurn + 0.1 * Math.sin(time * 0.43);
    this.visible = shown > 0.01;
    this.halo.update(shown * presence);
  }
}
