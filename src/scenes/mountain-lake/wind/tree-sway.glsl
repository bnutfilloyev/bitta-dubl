#include <mountain_lake_measures>

uniform float uWindTime, uGust;
/** where the tree bends to, x and z */
uniform vec2 uWindDirection;
/** how far its top is bent, in metres: along the wind and across it */
uniform vec2 uTreeLean;

/** Moves a point of the poplar. It is measured from the foot of the trunk. */
vec3 sway(vec3 point) {
  float height = max(point.y, 1e-4);
  float bend = pow(height / TREE_HEIGHT, 1.8);
  float twigs = smoothstep(0.10, 0.55, length(point.xz)) * (0.5 + uGust);
  vec2 across = vec2(-uWindDirection.y, uWindDirection.x);
  point.xz += (uWindDirection * uTreeLean.x + across * uTreeLean.y) * bend;
  point.x += twigs * 0.034 * sin(uWindTime * 2.1 + height * 2.7 + point.z * 6.0);
  point.y += twigs * 0.024 * sin(uWindTime * 1.7 + height * 3.1 + point.x * 5.0);
  point.z += twigs * 0.024 * cos(uWindTime * 1.9 + point.x * 5.0 + height);
  return point;
}
