#include <classroom_sunlight>

/** in set space, on the plane that throws the shadow */
varying vec3 vPoint;

/** just above the floor */
const float SHADOW_HEIGHT = 0.046;

/** Presses the plane flat on the floor along the rays of the sun. */
void main() {
  vPoint = (instanceMatrix * vec4(position, 1.0)).xyz;
  float way = max(vPoint.y - SHADOW_HEIGHT, 0.0) / uSunSlope.y;
  vec3 onFloor = vPoint + vec3(1.0, -uSunSlope.y, uSunSlope.x) * way;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(onFloor, 1.0);
}
