import * as THREE from 'three';
import '../../shaders/chunks';
import bakedLight from './baked-light.glsl?raw';
import wetFloor from './floor/wet-floor.glsl?raw';
import softboxLight from './stage/softbox-light.glsl?raw';
import carAxes from './traffic/car-axes.glsl?raw';
import streetLight from './traffic/street-light.glsl?raw';
import { CHANNEL } from './wall/channels';
import nightDrive from './wall/night-drive.glsl?raw';
import screenPicture from './wall/screen-picture.glsl?raw';
import { ROW } from './wall/screen-table';
import wallPicture from './wall/wall-picture.glsl?raw';

/** The numbers that wall/screen-table.ts writes and the shaders read. */
const table = `
const int CHANNELS = ${ROW.channels};
const int LEVELS = ${ROW.levels};
const int SHAPE = ${ROW.shape};
const int AREA = ${ROW.area};
const float LARGE_COVER = ${CHANNEL.largeCover.toFixed(1)};
const float STATIC = ${CHANNEL.static.toFixed(1)};
const float TEST_CARD = ${CHANNEL.testCard.toFixed(1)};
const float NO_SIGNAL = ${CHANNEL.noSignal.toFixed(1)};

uniform sampler2D uScreens;

vec4 tableRow(int row, int screen) {
  return texelFetch(uScreens, ivec2(screen, row), 0);
}
`;

Object.assign(THREE.ShaderChunk, {
  screen_wall_baked_light: bakedLight,
  screen_wall_car_axes: carAxes,
  screen_wall_night_drive: nightDrive,
  screen_wall_screen_picture: screenPicture,
  screen_wall_softbox_light: softboxLight,
  screen_wall_street_light: streetLight,
  screen_wall_table: table,
  screen_wall_wall_picture: wallPicture,
  screen_wall_wet_floor: wetFloor,
});
