#include <mayors_chair_points>
/** where on the path the star lets go of the spark, 0..1 */
attribute float aPlace;
attribute float aSeed;
uniform float uStarPlace;

const vec3 GREEN = vec3(0.2, 1.6, 0.6);
const vec3 GOLD = vec3(1.5, 1.1, 0.35);

void main() {
  float behind = uStarPlace - aPlace;
  float angle = aSeed * 37.0;
  vec3 spark = position
    + vec3(sin(angle), cos(angle * 1.7), sin(angle * 2.3)) * (0.04 + behind * 0.55);
  spark.y -= behind * behind * 1.6;

  float brightness = step(0.0, behind) * exp(-max(behind, 0.0) * 3.6);
  float twinkle = 0.4 + 0.6 * sin(uTime * 20.0 + angle * 9.0);
  vColor = mix(GREEN, GOLD, step(0.7, aSeed)) * brightness * uLevel * twinkle;

  vec4 view = modelViewMatrix * vec4(spark, 1.0);
  gl_PointSize = clamp(pointSize(0.022 + 0.036 * aSeed, view), 1.0, 18.0);
  gl_Position = projectionMatrix * view;
}
