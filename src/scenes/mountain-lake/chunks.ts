import * as THREE from 'three';
import '../../shaders/chunks';
import { BACKDROP, ROAD, TREE_HEIGHT, WATER_LEVEL } from './layout';
import backdrop from './light/backdrop.glsl?raw';
import headlights from './light/headlights.glsl?raw';
import stageLamps from './light/stage-lamps.glsl?raw';
import stageLight from './light/stage-light.glsl?raw';
import mirror from './water/mirror.glsl?raw';
import road from './water/road.glsl?raw';
import treeSway from './wind/tree-sway.glsl?raw';

/** The numbers of layout.ts. A shader may get this from several chunks. */
const measures = `
#ifndef MOUNTAIN_LAKE_MEASURES
#define MOUNTAIN_LAKE_MEASURES
const float WATER_LEVEL = ${WATER_LEVEL.toFixed(2)};
const float TREE_HEIGHT = ${TREE_HEIGHT.toFixed(2)};
const float BACKDROP_WIDTH = ${BACKDROP.width.toFixed(2)};
const float BACKDROP_HEIGHT = ${BACKDROP.height.toFixed(2)};
const float BACKDROP_BOTTOM = ${BACKDROP.bottom.toFixed(2)};
const float BACKDROP_DISTANCE = ${BACKDROP.distance.toFixed(2)};
const float BACKDROP_CURVE = ${BACKDROP.curve.toFixed(2)};
const float ROAD_DISTANCE = ${ROAD.distance.toFixed(2)};
const float ROAD_BENDS_FROM = ${ROAD.bendsFrom.toFixed(2)};
const float ROAD_BEND = ${ROAD.bend.toFixed(2)};
const float ROAD_CLIMB = ${ROAD.climb.toFixed(3)};

/** Blender axes (z up) to three.js axes (y up). */
vec3 fromBlender(vec3 point) {
  return vec3(point.x, point.z, -point.y);
}
#endif
`;

Object.assign(THREE.ShaderChunk, {
  mountain_lake_backdrop: backdrop,
  mountain_lake_headlights: headlights,
  mountain_lake_measures: measures,
  mountain_lake_mirror: mirror,
  mountain_lake_road: road,
  mountain_lake_stage_lamps: stageLamps,
  mountain_lake_stage_light: stageLight,
  mountain_lake_tree_sway: treeSway,
});
