import * as THREE from 'three';
import { lerp } from '../../../engine/math';
import type { SceneContext, SetNode } from '../../../engine/types';
import '../chunks';
import { nextTo, type Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import leatherShader from './leather.glsl?raw';

/** How far it is turned away from us at first, in radians. */
const SIDEWAYS = -1.32;
/** How much larger than its model it stands in the set. */
const SCALE = 1.06;

/** What the ground has to know to draw the shadow of the chair. */
export type ChairShadow = FloatingChair['shadow'];

/** The big leather chair. It is hit by the star, floats up and turns to us. */
export class FloatingChair {
  readonly shadow = {
    /** x and z in set space */
    uChairPlace: { value: new THREE.Vector2() },
    /** cosine and sine */
    uChairTurn: { value: new THREE.Vector2() },
    uShadowBlur: { value: 0 },
  };
  private readonly chair: SetNode;
  private readonly restHeight: number;
  private readonly bakedYaw: number;
  private readonly uniforms;

  constructor(
    { group, nodes, anchors }: SceneContext,
    { chairYaw }: Layout,
    shared: SharedUniforms,
  ) {
    this.chair = nodes.dyn_chair;
    this.restHeight = this.chair.position.y;
    this.bakedYaw = chairYaw;
    // lower and nearer to us than the real spotlight, so that the tufts catch a glint
    const glint = nextTo(anchors.chair, -0.35, 4.2, 2);
    const turnBack = new THREE.Matrix4().makeRotationY(-chairYaw);
    this.uniforms = {
      ...shared,
      uPower: { value: 1 },
      uPaintShare: { value: 0.05 },
      uBurnShare: { value: 0 },
      uWorldToChair: { value: new THREE.Matrix4() },
      uChairToModel: {
        value: new THREE.Matrix3().setFromMatrix4(turnBack).multiplyScalar(1 / SCALE),
      },
      uSpotlight: { value: 0 },
      uSpotlightPosition: { value: group.localToWorld(glint) },
      uStreetLampPosition: { value: group.localToWorld(anchors.street_lamp.clone()) },
      uFireRadius: { value: 0 },
      uFire: { value: 0 },
    };
    this.chair.mesh.material.extend({
      key: 'mayors-chair leather',
      uniforms: this.uniforms,
      declarations: `#include <mayors_chair_paint>\n${leatherShader}`,
      finish: `
        light = wetPaint(light, facing);
        light = chairLeather(light, texel, facing);
        light = max(light, 0.0);`,
    });
  }

  update(moment: Moment) {
    this.move(moment);
    const { power, spotlight, chair, presence } = moment;
    const { uPower, uWorldToChair, uSpotlight, uFireRadius, uFire } = this.uniforms;
    uPower.value = power * lerp(0.74, 1.15, spotlight);
    uSpotlight.value = spotlight;
    uFireRadius.value = chair.fire.radius;
    uFire.value = chair.fire.level * presence;
    this.chair.updateWorldMatrix(true, false);
    uWorldToChair.value.copy(this.chair.matrixWorld).invert();
  }

  private move({ time, chair: { lift, turnedAway } }: Moment) {
    const { position, rotation } = this.chair;
    const height = lift * (0.15 + 0.012 * Math.sin(time * 1.3));
    position.y = this.restHeight + height;
    rotation.set(
      Math.sin(time * 0.9) * 0.008 * lift,
      SIDEWAYS * turnedAway + Math.sin(time * 0.5) * 0.02 * lift,
      Math.sin(time * 1.1 + 1) * 0.01 * lift,
    );
    const { uChairPlace, uChairTurn, uShadowBlur } = this.shadow;
    const yaw = rotation.y + this.bakedYaw;
    uChairPlace.value.set(position.x, position.z);
    uChairTurn.value.set(Math.cos(yaw), Math.sin(yaw));
    uShadowBlur.value = 0.06 + 0.95 * height;
  }
}
