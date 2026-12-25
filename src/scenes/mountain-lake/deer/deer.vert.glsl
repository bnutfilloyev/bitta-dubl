#include <mountain_lake_measures>
#include <mountain_lake_mirror>

/** the deer was modelled at this angle to the shore */
const float STANCE = radians(14.0);
/** where the neck leaves the body, in the deer's own axes: x to the head, y up */
const vec3 NECK = vec3(0.120, 0.365, 0.0);
const float SIZE = 1.32;

uniform mat4 uMeshToDeer;
/** where it stands, and the camera, in set space */
uniform vec3 uDeer, uEye;
/** radians */
uniform float uHeadDown, uHeadTurn;
uniform float uWindTime;
varying vec2 vTextureUv;
/** measured from where the deer stands */
varying vec3 vPosition;
varying vec3 vNormal;

mat2 rotation(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

vec3 bendNeck(vec3 point) {
  point.xz = rotation(STANCE) * point.xz;
  vec3 fromNeck = point - NECK;
  float neck = smoothstep(-0.02, 0.16, dot(fromNeck, vec3(0.52, 0.854, 0.0))) * step(0.09, point.x);
  fromNeck.xy = rotation(-neck * uHeadDown) * fromNeck.xy;
  fromNeck.xz = rotation(-neck * uHeadTurn) * fromNeck.xz;
  point = NECK + fromNeck;
  float breath = 0.0016 * sin(uWindTime * 1.6);
  point.y += breath * smoothstep(0.2, 0.35, point.y);
  point.xz = rotation(-STANCE) * point.xz;
  return point;
}

void main() {
  vTextureUv = uv;
  vPosition = bendNeck((uMeshToDeer * vec4(position, 1.0)).xyz) * SIZE;
  vNormal = mat3(uMeshToDeer) * normal;
  vec3 point = vPosition + uDeer;
#ifdef IS_REFLECTION
  point.y = 2.0 * WATER_LEVEL - point.y;
  point = projectedOnWater(point, WATER_LEVEL + 0.004, uEye);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
