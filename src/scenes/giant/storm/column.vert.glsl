#include <giant_draw_billow>
uniform vec3 uGiantPosition;
uniform float uGathered;

/** Dust that turns with the whirlwind of grains, see inTheWhirlwind() in gathering.glsl. */
void main() {
  float way = fract(aSeed.x + uTime * 0.045);
  float height = way * smoothstep(0.02, 0.36, uGathered);
  float angle = aSeed.y * 6.28 - uTime * 1.25 - way * 5.0 - uGathered * 11.0;
  float radius = (0.25 + 1.25 * pow(height, 1.4)) * (0.7 + 0.6 * aSeed.z);
  vec3 center = uGiantPosition
    + vec3(cos(angle) * radius, 0.25 + height * 5.9, sin(angle) * radius * 0.8);
  float shown = smoothstep(0.0, 0.08, way) * (1.0 - smoothstep(0.70, 1.0, way));
  drawBillow(center, 1.0 + 0.7 * aSeed.w + height * 1.9, 0.72 * shown * uLevel);
}
