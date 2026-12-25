import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { LightPoints } from '../../../effects/light-points';
import { interleavedPoints } from '../../../effects/points';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import vertexShader from './savings.vert.glsl?raw';

const { randFloat } = THREE.MathUtils;

/** The savings leave their tin box as a thread of gold dust and sink into the boards. */
export class Savings extends THREE.Group {
  private readonly dust: LightPoints;
  private readonly glow: Glow;
  /** one of the live lamps of the set */
  private readonly lamp: THREE.Color;

  constructor(
    { group, anchors, quality, uniforms }: SceneContext,
    stack: THREE.Box3,
    shared: SharedUniforms,
  ) {
    super();
    const slot = anchors.tin_box.clone().add(new THREE.Vector3(0, 0.14, 0));
    const stackTop = stack.getCenter(new THREE.Vector3()).setY(stack.max.y);
    this.dust = new LightPoints(
      scatterGold(Math.round(150 * Math.max(0.6, quality.particles))),
      vertexShader,
      { ...shared, uTinBox: { value: slot }, uStackTop: { value: stackTop } },
    );
    this.glow = new Glow(slot, 0.42, '#ffb648', 0.55);
    this.add(this.dust, this.glow);

    const { x, y, z } = group.localToWorld(slot.clone());
    uniforms.uLampPosition.value[1].set(x, y, z, 0.34);
    this.lamp = uniforms.uLampColor.value[1];
  }

  update({ t, savings, airLevel }: Moment) {
    this.dust.visible = t > 0.13 && t < 0.38;
    this.glow.update(savings * airLevel * 0.8);
    this.lamp.setRGB(1.5, 0.85, 0.28).multiplyScalar(savings * airLevel);
  }
}

function scatterGold(count: number) {
  const rows = Array.from({ length: count }, () => {
    const besideThread = [randFloat(-1, 1), randFloat(-1, 1), randFloat(-1, 1)];
    return [...besideThread, randFloat(0.135, 0.25), Math.random()];
  });
  const layout = { position: 3, aStartsAt: 1, aSeed: 1 };
  return interleavedPoints(new Float32Array(rows.flat()), layout);
}
