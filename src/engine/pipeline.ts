import {
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import * as THREE from 'three';
import { FilmGrade } from '../effects/film-grade';
import type { Grade, Quality } from './types';

/** From the scene to the finished picture: bloom, tone mapping, film grade, lens fringing. */
export class Pipeline {
  private readonly composer: EffectComposer;
  private readonly film = new FilmGrade();
  private readonly bloom: BloomEffect;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    quality: Quality,
  ) {
    this.composer = new EffectComposer(renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: quality.msaa,
    });
    this.smoothOnlyTheScene();
    this.bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.72,
      luminanceSmoothing: 0.35,
      radius: 0.78,
      levels: quality.tier === 'low' ? 5 : 7,
    });
    ignoreBrokenPixels(this.bloom);

    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(
      new EffectPass(
        camera,
        this.bloom,
        new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
        this.film,
      ),
    );
    if (quality.tier === 'high') {
      const fringing = new ChromaticAberrationEffect({
        offset: new THREE.Vector2(0.0007, 0.0004),
        radialModulation: true,
        modulationOffset: 0.25,
      });
      this.composer.addPass(new EffectPass(camera, fringing));
    }
  }

  /** The buffer the scene is drawn into. */
  get sceneBuffer() {
    return this.composer.inputBuffer;
  }

  setMsaa(samples: number) {
    if (samples === this.composer.multisampling) return;
    this.composer.multisampling = samples;
    this.smoothOnlyTheScene();
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height, false);
  }

  grade(grade: Grade, fade: number, time: number, reducedMotion: boolean) {
    this.film.apply(grade, fade, time, reducedMotion);
    this.bloom.intensity = grade.bloom;
  }

  render(dt: number) {
    this.composer.render(dt);
  }

  /** The second buffer holds finished pictures, which have no edges to smooth. */
  private smoothOnlyTheScene() {
    this.composer.outputBuffer.samples = 0;
  }
}

/** Without this the bloom would spread a single NaN pixel over the whole picture. */
function ignoreBrokenPixels(bloom: BloomEffect) {
  const material = bloom.luminanceMaterial;
  const read = 'vec4 texel=texture2D(inputBuffer,vUv);';
  if (!material.fragmentShader.includes(read)) throw new Error('The bloom shader has changed');
  material.fragmentShader = material.fragmentShader.replace(
    read,
    `${read}if(!(texel.r+texel.g+texel.b<6e4))texel=vec4(0.);`,
  );
}
