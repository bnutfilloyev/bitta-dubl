/** house.bin stores whole numbers */
const float UNITS_PER_METRE = 20000.0;

attribute float aBoard;
/**
 * A column for each board. First row: its place, and in w how firmly it sits, 0..1. Second row:
 * its rotation as a quaternion.
 */
uniform highp sampler2D uBoardPoses;
varying float vSeated;

vec3 rotate(vec4 rotation, vec3 v) {
  return v + 2.0 * cross(rotation.xyz, cross(rotation.xyz, v) + rotation.w * v);
}

void poseBoard(inout vec3 point, inout vec3 direction) {
  int board = int(aBoard + 0.5);
  vec4 place = texelFetch(uBoardPoses, ivec2(board, 0), 0);
  vec4 rotation = texelFetch(uBoardPoses, ivec2(board, 1), 0);
  point = rotate(rotation, point / UNITS_PER_METRE) + place.xyz;
  direction = rotate(rotation, direction);
  vSeated = place.w;
}
