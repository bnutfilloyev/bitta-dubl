#include <classroom_ribbon>

/** in sizes of the drawing */
attribute float aAlong;
/** film time at which the drawing passes this point, and at which its flight ends */
attribute float aPassedAt, aEndsAt;
attribute float aScale, aIsYellow;

uniform float uFilmTime;

varying float vSide, vAlong, vPassedAt, vScale, vIsYellow;
/** 0..1, the trail goes out with its drawing */
varying float vPresence;
/** in metres from the camera */
varying float vDistance;

vec3 toView(vec3 point) {
  return (modelViewMatrix * vec4(point, 1.0)).xyz;
}

void main() {
  vec3 view = toView(position);
  float halfWidth = 0.016 * pow(max(aScale, 0.05), 0.7);
  view += acrossLine(view, toView(aPrevious), toView(aNext)) * aSide * halfWidth;
  vSide = aSide;
  vAlong = aAlong;
  vPassedAt = aPassedAt;
  vScale = aScale;
  vIsYellow = aIsYellow;
  vPresence = 1.0 - smoothstep(aEndsAt - 0.045, aEndsAt - 0.005, uFilmTime);
  vDistance = -view.z;
  gl_Position = projectionMatrix * vec4(view, 1.0);
}
