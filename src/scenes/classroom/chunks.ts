import * as THREE from 'three';
import '../../shaders/chunks';
import ribbon from './chalk/ribbon.glsl?raw';
import { WINDOW_WALL } from './light/sunlight';
import sunlight from './light/sunlight.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  classroom_ribbon: ribbon,
  classroom_sunlight: `const float WINDOW_WALL = ${WINDOW_WALL};\n${sunlight}`,
});
