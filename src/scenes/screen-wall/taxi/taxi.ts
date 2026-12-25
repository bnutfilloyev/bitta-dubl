import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import type { SceneContext, SetNode } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { Bodywork, type LampColors } from './bodywork';
import { CarModel, PARTS } from './car-model';
import { UNDERSIDE } from './finishes';
import { Headlights } from './headlights';
import { createUnderside } from './underside';
import { WheelBlur } from './wheel-blur';

const UP = new THREE.Vector3(0, 1, 0);

/** The white taxi on its turntable, and its reflection in the polished top. */
export class Taxi extends THREE.Group {
  private readonly lamps: LampColors = {
    headlight: new THREE.Color(),
    sign: new THREE.Color(),
    tailLight: new THREE.Color(),
  };
  private readonly model: CarModel;
  private readonly reflection: CarModel;
  private readonly wheelBlur: WheelBlur;
  private readonly headlights: Headlights;
  private readonly signHalo: Glow;
  private readonly turntable: SetNode;
  private readonly eyeAtCar = new THREE.Vector3();

  constructor(
    context: SceneContext,
    private readonly layout: Layout,
    private readonly shared: SharedUniforms,
  ) {
    super();
    const { car, turntable } = layout;
    const bodywork = new Bodywork(context, car.halfTrack, this.lamps, shared);

    this.model = new CarModel(context, car, bodywork.createMaterials(false));
    this.wheelBlur = new WheelBlur(car, shared);
    this.headlights = new Headlights(car);
    this.signHalo = new Glow(car.sign.clone().setY(car.sign.y + 0.02), 0.95, '#ffc878', 0.24);
    this.model.add(this.wheelBlur, this.headlights, this.signHalo);

    // upside down below the top of the turntable, see `FloorReflections`
    const leftOut = context.quality.tier === 'low' ? ['dyn_trim', 'taillens'] : [];
    this.reflection = new CarModel(context, car, bodywork.createMaterials(true), leftOut);
    const underside = createUnderside(bodywork.createMaterial(UNDERSIDE, true));
    underside.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(car.yaw));
    this.reflection.add(underside);
    const mirror = new THREE.Group();
    mirror.position.y = 2 * turntable.height;
    mirror.scale.y = -1;
    mirror.add(this.reflection);

    this.add(this.model, mirror);
    // both models are copies of these parts
    for (const name of PARTS.baked) context.nodes[name].removeFromParent();
    for (const name of PARTS.unlit) context.unlitNodes[name].removeFromParent();
    this.turntable = context.nodes.dyn_table;
  }

  update(moment: Moment) {
    const { car } = this.layout;
    const turn = THREE.MathUtils.degToRad(moment.heading - car.yaw);
    this.turntable.rotation.y = turn;
    this.model.update(turn, moment.wheelTurn);
    this.reflection.update(turn, moment.wheelTurn);
    const nose = car.nose.clone().applyAxisAngle(UP, turn);
    this.shared.uCarNose.value.set(nose.x, nose.z);

    this.updateLamps(moment);
    this.wheelBlur.update(moment.drive);
    this.eyeAtCar.copy(moment.eye).sub(car.position).applyAxisAngle(UP, -turn);
    this.headlights.update(moment, this.eyeAtCar);
    this.signHalo.update(moment.airLevel * moment.sign);
  }

  private updateLamps({ headlights, sign, signFlicker, power }: Moment) {
    const { headlight, sign: signLamp, tailLight } = this.lamps;
    headlight.setRGB(1, 0.86, 0.62).multiplyScalar(headlights * 7 * power);
    signLamp.setRGB(1, 0.78, 0.44).multiplyScalar((0.03 + 0.62 * sign * signFlicker) * power);
    tailLight.setRGB(1, 0.03, 0.01).multiplyScalar((0.05 + headlights * 0.8) * power);
  }
}
