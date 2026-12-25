#include <giant_draw_billow>

/** A bank of dust that rolls along behind the village, in front of the curved cloth. */
void main() {
  float x = mix(-8.0, 8.0, fract(aSeed.x + uTime * 0.012 * (1.0 + aSeed.y)));
  float size = 3.0 + 2.6 * aSeed.y;
  vec3 center = vec3(
    x,
    0.10 + size * 0.16 + aSeed.w * 0.5,
    -mix(9.2, 11.2, aSeed.z) + 0.028 * x * x
  );
  drawBillow(center, size, 0.40 * (1.0 - smoothstep(4.6, 6.6, abs(x))) * uLevel);
}
