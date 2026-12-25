import * as THREE from 'three';
import '../../shaders/chunks';
import drawGrain from './body/draw-grain.glsl?raw';
import erosion from './body/erosion.glsl?raw';
import gathering from './body/gathering.glsl?raw';
import grain from './body/grain.glsl?raw';
import sandLight from './body/sand-light.glsl?raw';
import wind from './body/wind.glsl?raw';
import ground from './ground/ground.glsl?raw';
import haze from './haze.glsl?raw';
import drawBillow from './storm/draw-billow.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  giant_haze: haze,
  giant_draw_billow: drawBillow,
  /** what the vertex shaders of the giant have in common, each part builds on those before it */
  giant_sand: [haze, grain, wind, ground, gathering, erosion, sandLight, drawGrain].join('\n'),
});
