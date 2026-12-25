import * as THREE from 'three';
import { ADDITIVE } from '../../../effects/blending';
import { Glow } from '../../../effects/glow';
import { LightBeam } from '../../../effects/light-beam';
import type { Car } from '../layout';
import type { Moment } from '../moment';
import streakFragmentShader from './lens-streak.frag.glsl?raw';
import streakVertexShader from './lens-streak.vert.glsl?raw';

interface Flare {
  lamp: THREE.Vector3;
  glow: Glow;
  level: number;
}

/** What the headlights do to the air and to the lens of the camera. */
export class Headlights extends THREE.Group {
  private readonly nose: THREE.Vector3;
  private readonly flares: Flare[];
  private readonly beams: LightBeam[];
  private readonly streaks: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[];
  private readonly toEye = new THREE.Vector3();

  constructor({ headlights, nose }: Car) {
    super();
    this.nose = nose;
    const inFrontOf = (lamp: THREE.Vector3, distance: number) =>
      lamp.clone().addScaledVector(nose, distance);
    const flare = (lamp: THREE.Vector3, size: number, level: number) => ({
      lamp,
      glow: new Glow(inFrontOf(lamp, 0.05), size, '#ffe2b4', 0.62),
      level,
    });
    this.flares = headlights.flatMap(({ inner, outer }) => [
      flare(inner, 0.85, 0.5),
      flare(outer, 0.5, 0.28),
    ]);
    this.beams = headlights.map(({ inner }) => createBeam(inFrontOf(inner, 0.04), nose));
    this.streaks = headlights.map(({ inner, outer }) => {
      const streak = createLensStreak();
      streak.position.copy(inFrontOf(inner.clone().lerp(outer, 0.5), 0.12));
      return streak;
    });
    this.add(...this.flares.map(({ glow }) => glow), ...this.beams, ...this.streaks);
  }

  /** `eye` is the camera in the space of the car as it was baked. */
  update({ headlights, airLevel, drive, time }: Moment, eye: THREE.Vector3) {
    const lamps = headlights * airLevel;
    for (const { lamp, glow, level } of this.flares) {
      const facing = this.facing(this.toEye.copy(eye).sub(lamp));
      glow.update(lamps * level * (0.05 + 0.95 * facing ** 5));
    }
    const facing = this.facing(this.toEye.copy(eye).setY(0));
    const beam = lamps * (0.65 + 0.35 * drive) * (1 - 0.72 * facing ** 4);
    this.beams.forEach((shaft) => shaft.update(beam, time));
    this.streaks.forEach((streak, i) => {
      const shimmer = 1 + 0.12 * Math.sin(time * 23 + i * 2);
      const level = lamps * (0.03 + 0.97 * facing ** 5) * shimmer;
      streak.material.uniforms.uIntensity.value = level * 0.95;
      streak.visible = level > 0.004;
    });
  }

  /** 1 when the car looks straight into the camera, 0 from the side. */
  private facing(toEye: THREE.Vector3) {
    return Math.max(0, toEye.normalize().dot(this.nose));
  }
}

function createBeam(from: THREE.Vector3, nose: THREE.Vector3) {
  const to = from.clone().addScaledVector(nose, 4.4);
  to.y -= 0.62;
  return new LightBeam({
    from,
    to,
    startRadius: 0.07,
    endRadius: 0.95,
    color: '#ffe3b6',
    intensity: 0.072,
    fade: 1.9,
    smoke: 0.9,
  });
}

/** The long blue line that an anamorphic lens draws through a bright lamp. */
function createLensStreak() {
  const streak = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      ...ADDITIVE,
      depthTest: false,
      uniforms: { uIntensity: { value: 0 } },
      vertexShader: streakVertexShader,
      fragmentShader: streakFragmentShader,
    }),
  );
  streak.renderOrder = 6;
  streak.frustumCulled = false;
  return streak;
}
