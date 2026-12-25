import * as THREE from 'three';
import '../../shaders/chunks';
import glowingPoints from './glowing-points.glsl?raw';
import wetPaint from './street/wet-paint.glsl?raw';
import { waveShader } from './wave';

Object.assign(THREE.ShaderChunk, {
  mayors_chair_points: glowingPoints,
  mayors_chair_paint: wetPaint,
  mayors_chair_wave: waveShader,
});
