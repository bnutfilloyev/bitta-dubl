import * as THREE from 'three';
import '../../shaders/chunks';
import draught from './chairs/draught.glsl?raw';
import { CHAIRS } from './cues';
import lightCone from './lamps/light-cone.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  crew_chairs: `#define CHAIRS ${CHAIRS}`,
  crew_draught: draught,
  crew_light_cone: lightCone,
});
