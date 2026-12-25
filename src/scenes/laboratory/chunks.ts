import * as THREE from 'three';
import '../../shaders/chunks';
import bubble from './bubble.glsl?raw';
import vapourMarch from './vapour/vapour-march.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  laboratory_bubble: bubble,
  laboratory_vapour_march: vapourMarch,
});
