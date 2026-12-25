#include <mountain_lake_mirror>

/** height of the road below the truck */
const float ROAD_LEVEL = 0.47;

/** in set space */
uniform vec3 uEye, uLamp;
varying vec2 vOnStreak;
varying vec3 vPosition;

void main() {
  vOnStreak = uv;
  vec3 mirrored = vec3(uLamp.x, 2.0 * ROAD_LEVEL - uLamp.y, uLamp.z);
  vec3 toEye = normalize(vec3(uEye.x - mirrored.x, 0.0, uEye.z - mirrored.z));
  vec3 right = vec3(toEye.z, 0.0, -toEye.x);
  vec3 point = mirrored + right * (uv.x - 0.5) * 0.62 + vec3(0.0, (uv.y - 0.62) * 3.0, 0.0);
  vPosition = projectedOnWater(point, ROAD_LEVEL + 0.006, uEye);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
