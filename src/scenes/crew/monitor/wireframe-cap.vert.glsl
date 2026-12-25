attribute vec3 aStart;
attribute vec3 aEnd;
uniform float uTime;
varying float vNear;
varying float vSide;
varying float vHeight;

const float TILT = 0.30;
/** where the cap stands on the screen, in metres from its middle */
const vec2 PLACE = vec2(-0.048, 0.018);
const float HALF_LINE_WIDTH = 0.00095;
const float CAP_HEIGHT = 0.33;

/** Turns the cap, tilts it to the camera and projects it on the screen. Keeps the depth in z. */
vec3 onScreen(vec3 point) {
  float angle = uTime * 0.55;
  float x = cos(angle) * point.x + sin(angle) * point.z;
  float z = cos(angle) * point.z - sin(angle) * point.x;
  float y = cos(TILT) * point.y - sin(TILT) * z;
  float depth = sin(TILT) * point.y + cos(TILT) * z;
  return vec3(vec2(x, y) * 0.74 / (1.0 - depth * 0.9), depth);
}

void main() {
  vec3 start = onScreen(aStart);
  vec3 end = onScreen(aEnd);
  vec2 along = end.xy - start.xy;
  along /= max(length(along), 1e-5);
  vec3 point = mix(start, end, position.y);

  vNear = smoothstep(-0.17, 0.17, point.z);
  vSide = position.x;
  vHeight = mix(aStart.y, aEnd.y, position.y) / CAP_HEIGHT + 0.5;
  vec2 place = point.xy + vec2(-along.y, along.x) * position.x * HALF_LINE_WIDTH + PLACE;
  // a hair in front of the screen
  gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 0.0015, 1.0);
}
