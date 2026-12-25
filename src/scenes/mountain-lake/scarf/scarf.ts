import * as THREE from 'three';
import { smoothstep } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import { bendTrunk } from '../wind/wind';
import {
  CenterLine,
  FREE_END,
  LOOP,
  SAMPLES,
  SHORT_SIDE,
  WIDTH,
  type ScarfPose,
} from './center-line';
import { clothShape } from './cloth-shape';
import clothVertex from './cloth.vert.glsl?raw';
import { flownAt, fly } from './flight';
import knotVertex from './knot.vert.glsl?raw';
import { ScarfShadow } from './shadow';
import fragmentShader from './wool.frag.glsl?raw';

/** From the bark to the middle of the cloth, in metres. */
const CLEARANCE = 0.013;

const DEFINES = {
  IS_SCARF: '',
  SAMPLES,
  FREE_END: FREE_END.toFixed(2),
  LOOP: LOOP.toFixed(2),
  SHORT_SIDE: SHORT_SIDE.toFixed(2),
  WIDTH: WIDTH.toFixed(2),
};

/** After the beams, which would print their outline on the cloth, and before the snow. */
const RENDER_ORDER = 5.5;

/**
 * A red scarf, tied to the poplar. The headlights shine through it, and at the end it comes loose
 * and leads the camera to the next set.
 */
export class Scarf extends THREE.Group {
  private readonly line: CenterLine;
  private readonly lineTexture: THREE.DataTexture;
  private readonly shadow: ScarfShadow;
  /** from the middle of the trunk to the middle of the cloth around it */
  private readonly radius: number;
  /** the middle of the trunk at the knot in a calm, and its height above the ground */
  private readonly tiedTo: THREE.Vector3;
  private readonly knotHeight: number;
  private readonly uniforms;
  private readonly reflection: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly knot: THREE.Mesh;

  constructor({ anchors, info, quality }: SceneContext, shared: SharedUniforms) {
    super();
    this.tiedTo = anchors.knot;
    this.knotHeight = anchors.knot.y - anchors.tree.y;
    this.radius = (info.extra.trunk_radius as number) + CLEARANCE;
    this.line = new CenterLine(this.radius);
    this.lineTexture = new THREE.DataTexture(
      this.line.data,
      SAMPLES,
      3,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    this.shadow = new ScarfShadow(shared.uHeadlights.value);
    shared.uScarfShadow.value = this.shadow.texture;
    this.uniforms = {
      ...shared,
      uLine: { value: this.lineTexture },
      uLoose: { value: 0 },
      uOpacity: { value: 1 },
      uTrunkMiddle: { value: new THREE.Vector3() },
      uTrunkFront: { value: new THREE.Vector3() },
      // with some room for the folds
      uTrunkRadius: { value: this.radius + 0.012 },
      uCabLamp: { value: anchors.cab_lamp },
      uCabLight: { value: 0 },
      uKnot: { value: new THREE.Vector3() },
      uKnotSize: { value: 1 },
    };

    const shape = clothShape(quality.tier);
    const cloth = this.createMesh(shape, clothVertex);
    this.reflection = this.createMesh(shape, clothVertex, { IS_REFLECTION: '' });
    this.reflection.material.depthWrite = false;
    this.reflection.renderOrder = 1.5;
    this.knot = this.createMesh(new THREE.SphereGeometry(1, 40, 28), knotVertex);
    this.add(cloth, this.reflection, this.knot);
  }

  update(moment: Moment) {
    const { t, gap, isUpright, wind, scarfLoose, truck } = moment;
    const { uniforms } = this;
    const flown = flownAt(t, gap, isUpright);
    // it melts into the dark of the gap
    const opacity = 1 - smoothstep(0.94, 0.992, flown);
    this.visible = opacity > 0;
    if (!this.visible) return;
    this.reflection.visible = gap < 0.1;
    uniforms.uOpacity.value = opacity;
    uniforms.uLoose.value = scarfLoose;
    uniforms.uCabLight.value = truck.cabLight;

    const trunkMiddle = uniforms.uTrunkMiddle.value.copy(this.tiedTo);
    bendTrunk(trunkMiddle, this.knotHeight, wind);
    const pose = poseInWind(moment, trunkMiddle);
    fly(pose, flown);
    // the knot sits on the side of the trunk that faces the rail
    const trunkFront = uniforms.uTrunkFront.value;
    trunkFront.set(-Math.sin(pose.heading), 0, Math.cos(pose.heading));
    pose.place.addScaledVector(trunkFront, this.radius);

    this.placeKnot(pose, trunkFront);
    this.line.lay(pose);
    this.lineTexture.needsUpdate = true;
    this.shadow.cast(this.line);
  }

  /** The knot shrinks when the scarf comes loose. */
  private placeKnot({ place, heading, loose }: ScarfPose, trunkFront: THREE.Vector3) {
    const { uKnot, uKnotSize } = this.uniforms;
    this.knot.position.copy(place).addScaledVector(trunkFront, 0.012);
    this.knot.rotation.y = -heading;
    this.knot.visible = loose < 0.45;
    uKnot.value.copy(this.knot.position);
    uKnotSize.value = 1 - smoothstep(0, 0.45, loose);
  }

  private createMesh(
    shape: THREE.BufferGeometry,
    vertexShader: string,
    defines: Record<string, string> = {},
  ) {
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      defines: { ...DEFINES, ...defines },
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.renderOrder = RENDER_ORDER;
    // the shaders put it far away from where its geometry seems to be
    mesh.frustumCulled = false;
    return mesh;
  }
}

/** How the scarf hangs in the wind while it is tied to `place`. */
function poseInWind({ windTime: time, wind, scarfLoose }: Moment, place: THREE.Vector3): ScarfPose {
  return {
    time,
    place: place.clone(),
    heading: wind.heading,
    climb: 0.1 + 0.12 * (wind.gust - 0.5) + 0.03 * Math.sin(time * 0.7),
    gust: wind.gust,
    loose: scarfLoose,
  };
}
