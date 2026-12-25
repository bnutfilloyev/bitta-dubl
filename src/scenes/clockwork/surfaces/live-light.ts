import * as THREE from 'three';
import type { SceneContext, SetNode } from '../../../engine/types';
import '../chunks';
import { goldInRoom, mixSunlight } from '../daylight';
import type { Moment } from '../moment';
import finish from './finish.glsl?raw';
import liveLight from './live-light.glsl?raw';
import stillSurface from './still-surface.glsl?raw';
import turningSurface from './turning-surface.glsl?raw';
import turningVertex from './turning-surface.vert.glsl?raw';

const GOLD = new THREE.Color(4.4, 2.4, 0.5);

/** What changes on the baked surfaces: sun, dusk, lanterns, and the gold that floods the room. */
export class LiveLight {
  private readonly sunColor = new THREE.Color();
  private readonly uniforms;

  /** `lanterns` has world positions in xyz and the brightness in w. */
  constructor(
    { group, nodes, anchors, uniforms }: SceneContext,
    private readonly sunlight: Record<string, THREE.IUniform>,
    lanterns: THREE.Vector4[],
  ) {
    this.uniforms = {
      uSunColor: { value: this.sunColor },
      uLanterns: { value: lanterns },
      uDialCenter: { value: group.localToWorld(anchors.dial.clone()) },
      uWorldToSet: uniforms.uWorldToSet,
      uGoldRadius: { value: 0 },
      uDusk: { value: 0 },
    };
    for (const [name, node] of Object.entries(nodes)) {
      if (name.startsWith('dyn_')) this.lightTurning(node);
      else this.lightStill(node, name !== 'bake_stage');
    }
  }

  update(moment: Moment) {
    mixSunlight(this.sunColor, moment, 2.3, GOLD).multiplyScalar(moment.power);
    this.uniforms.uGoldRadius.value = goldInRoom(moment.t);
    this.uniforms.uDusk.value = moment.dusk;
  }

  private lightStill({ mesh }: SetNode, isSnowy: boolean) {
    mesh.material.extend({
      key: 'clockwork still',
      uniforms: { ...this.uniforms, ...this.sunlight, uSnowy: { value: isSnowy ? 1 : 0 } },
      declarations: liveLight + stillSurface,
      finish,
    });
  }

  private lightTurning({ mesh }: SetNode) {
    mesh.material.extend({
      key: 'clockwork turning',
      uniforms: this.uniforms,
      vertexDeclarations: turningVertex,
      vertexMain: 'passBothPoses();',
      declarations: liveLight + turningSurface,
      finish,
    });
  }
}
