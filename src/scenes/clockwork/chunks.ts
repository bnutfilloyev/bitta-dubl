import * as THREE from 'three';
import '../../shaders/chunks';
import panes from './dial/panes.glsl?raw';
import { LIGHTING_ORDER } from './lanterns/schedule';
import flake from './snow/flake.glsl?raw';
import { MASK_SIZE } from './sun/dial-glass';
import sunProjection from './sun/sun-projection.glsl?raw';
import sunlight from './sun/sunlight.glsl?raw';

/** What scripts and shaders both have to know. A shader may get this from several chunks. */
const measures = `
#ifndef CLOCKWORK_MEASURES
#define CLOCKWORK_MEASURES
const int LANTERNS = ${LIGHTING_ORDER.length};
const float MASK_SIZE = ${MASK_SIZE.toFixed(2)};
/** as DIAL in blender/clockwork/train.py */
const vec3 DIAL_CENTER = vec3(0.0, 4.2, -11.6);
#endif
`;

Object.assign(THREE.ShaderChunk, {
  clockwork_flake: flake,
  clockwork_measures: measures,
  clockwork_panes: panes,
  clockwork_sun_projection: sunProjection,
  clockwork_sunlight: sunlight,
});
