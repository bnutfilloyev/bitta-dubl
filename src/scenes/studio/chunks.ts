import * as THREE from 'three';
import '../../shaders/chunks';
import flame from './fire/flame.glsl?raw';
import river from './fire/river.glsl?raw';
import roomLight from './light/room-light.glsl?raw';

Object.assign(THREE.ShaderChunk, {
  studio_flame: flame,
  studio_river: river,
  studio_room_light: roomLight,
});
