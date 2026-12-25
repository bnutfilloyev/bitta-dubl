import * as THREE from 'three';
import { FRAMES_PER_SECOND } from '../engine/timecode';
import filmFrame from './film-frame.glsl?raw';
import floatingDust from './floating-dust.glsl?raw';
import offScreen from './off-screen.glsl?raw';
import valueNoise from './value-noise.glsl?raw';
import valueNoise2d from './value-noise-2d.glsl?raw';

/** Lets every shader of the film write `#include <value_noise>`. */
Object.assign(THREE.ShaderChunk, {
  film_frame: `const float FRAMES_PER_SECOND = ${FRAMES_PER_SECOND.toFixed(1)};\n${filmFrame}`,
  floating_dust: floatingDust,
  off_screen: offScreen,
  value_noise: valueNoise,
  value_noise_2d: valueNoise2d,
});
