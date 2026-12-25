#include <value_noise>
#include <classroom_ribbon>

/** metres from the start of the line, and to its nearer end */
attribute float aAlong, aFromEnd;
/** 0..1, when the chalk gets here */
attribute float aDrawnAt;
attribute float aIsYellow, aIsAdded, aWeight, aPart;
attribute vec2 aJoint;

uniform float uTime, uAirborne, uHalfWidth, uWingAngle, uWheelAngle, uFolded;

varying float vSide, vAlong, vFromEnd, vDrawnAt, vIsYellow, vIsAdded;
/** in metres from the camera */
varying float vDistance;

vec2 turnAround(vec2 point, vec2 center, float angle) {
  point -= center;
  return center + vec2(
    point.x * cos(angle) - point.y * sin(angle),
    point.x * sin(angle) + point.y * cos(angle)
  );
}

/** `side` is 1 for the wing near the viewer and -1 for the other one. */
vec3 flap(vec3 point, float side) {
  float outwards = point.y - aJoint.y;
  point.x -= abs(outwards) * uFolded * 0.55;
  outwards *= 1.0 - 0.62 * uFolded;
  point.y = aJoint.y + outwards * cos(uWingAngle);
  point.z += side * abs(outwards) * sin(uWingAngle) * uAirborne;
  return point;
}

vec3 swingTail(vec3 point) {
  float fromKite = clamp(-(point.y + 0.24) * 2.6 - (point.x + 0.16) * 0.9, 0.0, 2.0);
  vec3 swing = vec3(
    sin(fromKite * 5.0 - uTime * 3.1) * 0.10,
    sin(fromKite * 6.0 - uTime * 2.2) * 0.03,
    cos(fromKite * 4.0 - uTime * 2.6) * 0.14
  );
  return point + swing * fromKite * uAirborne;
}

vec3 flicker(vec3 point) {
  float fromNozzle = max(0.0, -0.36 - point.x);
  point.x -= fromNozzle * (0.28 * sin(uTime * 27.0 + point.y * 40.0) + 0.25) * uAirborne;
  point.y += fromNozzle * 0.18 * sin(uTime * 21.0 + fromNozzle * 30.0) * uAirborne;
  return point;
}

/** Every eighth of a second the lines shake, as if they were drawn anew. */
vec3 tremble(vec3 point) {
  float drawing = floor(uTime * 8.0);
  vec3 shake = vec3(
    valueNoise(point * 9.0 + drawing * 3.1),
    valueNoise(point * 9.0 + drawing * 5.7 + 40.0),
    valueNoise(point * 9.0 + drawing * 2.3 + 80.0)
  ) - 0.5;
  return point + shake * 0.016 * uAirborne;
}

vec3 toView(vec3 point) {
  point.z *= uAirborne;
  int part = int(aPart + 0.5);
  if (part == NEAR_WING) point = flap(point, 1.0);
  else if (part == FAR_WING) point = flap(point, -1.0);
  else if (part == KITE_TAIL) point = swingTail(point);
  else if (part == FLAME) point = flicker(point);
  else if (part == WHEEL) point.xy = turnAround(point.xy, aJoint, -uWheelAngle);
  else if (part == PEDALS) point.xy = turnAround(point.xy, aJoint, -uWheelAngle * 0.6);
  return (modelViewMatrix * vec4(tremble(point), 1.0)).xyz;
}

void main() {
  vec3 view = toView(position);
  view += acrossLine(view, toView(aPrevious), toView(aNext)) * aSide * uHalfWidth * aWeight;
  vSide = aSide;
  vAlong = aAlong;
  vFromEnd = aFromEnd;
  vDrawnAt = aDrawnAt;
  vIsYellow = aIsYellow;
  vIsAdded = aIsAdded;
  vDistance = -view.z;
  gl_Position = projectionMatrix * vec4(view, 1.0);
}
