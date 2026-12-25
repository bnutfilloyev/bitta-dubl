#include <value_noise>

/** in set space */
uniform vec3 uKnot;
uniform float uKnotSize;
varying vec3 vPosition, vNormal, vAlong, vAcross;
varying vec3 vOnCloth;
varying vec2 vFold;

/** Twisted folds, -1..1, on a ball of cloth. */
float twistAt(vec3 direction) {
  float turn = atan(direction.y, direction.z);
  return sin(turn * 5.0 + direction.x * 3.4 + 1.2 * sin(direction.x * 4.0 + turn));
}

vec3 knotAt(vec3 direction) {
  float radius = 1.0 + 0.13 * twistAt(direction)
    + 0.25 * (valueNoise(direction * 1.7 + 3.0) - 0.5)
    - 0.24 * smoothstep(0.55, 1.0, abs(direction.x));
  return direction * vec3(0.040, 0.046, 0.034) * radius;
}

/** Lit as if the wind did not turn it, which is close enough for a knot of 8 centimetres. */
void main() {
  vec3 direction = normalize(position);
  vAlong = normalize(cross(direction, vec3(0.31, 0.93, 0.12)));
  vAcross = cross(direction, vAlong);
  vec3 point = knotAt(direction);
  vec3 slopeAlong = knotAt(normalize(direction + vAlong * 0.03)) - point;
  vec3 slopeAcross = knotAt(normalize(direction + vAcross * 0.03)) - point;
  vNormal = normalize(cross(slopeAlong, slopeAcross) + direction * 1e-7);
  if (dot(vNormal, direction) < 0.0) vNormal = -vNormal;

  vPosition = point * uKnotSize + uKnot;
  vOnCloth = vec3(direction.x * 0.05, 0.2 + direction.y * 0.06, 0.0);
  vFold = vec2(twistAt(direction), 0.9);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point * uKnotSize, 1.0);
}
