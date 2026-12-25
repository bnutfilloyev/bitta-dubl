import { BlendFunction, Effect } from 'postprocessing';
import * as THREE from 'three';
import { FRAMES_PER_SECOND } from '../engine/timecode';
import type { Grade } from '../engine/types';
import '../shaders/chunks';
import fragmentShader from '../shaders/film-grade.glsl?raw';

/** The last step of the picture: colour grade, vignette, film grain and projector flicker. */
export class FilmGrade extends Effect {
  constructor() {
    super('FilmGrade', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['uLift', new THREE.Uniform(new THREE.Vector3())],
        ['uGain', new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ['uSaturation', new THREE.Uniform(1)],
        ['uContrast', new THREE.Uniform(1)],
        ['uGrain', new THREE.Uniform(0)],
        ['uVignette', new THREE.Uniform(0)],
        ['uFlicker', new THREE.Uniform(0)],
        ['uSeed', new THREE.Uniform(0)],
        ['uFade', new THREE.Uniform(0)],
      ]),
    });
  }

  /** `fade` goes from the picture (0) to black (1). */
  apply(grade: Grade, fade: number, time: number, reducedMotion: boolean) {
    this.set('uLift', grade.lift);
    this.set('uGain', grade.gain);
    this.set('uSaturation', grade.saturation);
    this.set('uContrast', grade.contrast);
    this.set('uGrain', grade.grain);
    this.set('uVignette', grade.vignette);
    this.set('uFade', fade);
    this.set('uFlicker', reducedMotion ? 0 : 0.018);
    this.set('uSeed', reducedMotion ? 1 : Math.floor(time * FRAMES_PER_SECOND) % 997);
  }

  private set(name: string, value: number | number[]) {
    const uniform = this.uniforms.get(name)!;
    if (Array.isArray(value)) (uniform.value as THREE.Vector3).fromArray(value);
    else uniform.value = value;
  }
}
