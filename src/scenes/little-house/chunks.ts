import * as THREE from 'three';
import '../../shaders/chunks';
import points from './air/points.glsl?raw';
import crossings from './light/crossings.glsl?raw';
import lantern from './light/lantern.glsl?raw';
import skylight from './light/skylight.glsl?raw';
import sunlight from './light/sunlight.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  little_house_crossings: crossings,
  little_house_lantern: lantern,
  little_house_points: points,
  little_house_skylight: skylight,
  little_house_sunlight: sunlight,
});
