#include <giant_draw_billow>
uniform vec3 uGiantPosition;
uniform float uEroded;

/** The cloud that the giant turns into. It sinks and drifts away to the right. */
void main() {
  float way = clamp(uEroded * 1.25 - aSeed.z * 0.25, 0.0, 1.0);
  float height = mix(0.5 + aSeed.x * 3.5, 0.45 + aSeed.x * 1.15, smoothstep(0.05, 0.75, way));
  vec3 center = uGiantPosition + vec3(
    (aSeed.y - 0.45) * 3.0 + way * way * 7.0,
    height,
    -0.2 + (aSeed.w - 0.5) * 1.8 + way * 1.2
  );
  float shown = smoothstep(0.0, 0.20, way) * (1.0 - smoothstep(0.62, 1.0, way))
    * (1.0 - smoothstep(3.6, 6.8, center.x));
  drawBillow(center, 1.7 + 1.3 * aSeed.z + way * 1.7, 0.80 * shown);
}
