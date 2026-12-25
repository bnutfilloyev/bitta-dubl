#include <giant_draw_billow>
uniform vec3 uGiantPosition;
/** `uLevel` is for the puffs at his feet, this one for those round his hand */
uniform float uHandLevel;

/** a little above the point where his hand comes to rest */
const vec3 HAND = vec3(0.25, 0.14, -5.0);

/** Puffs that run outwards over the ground, where the giant stands and where his hand lands. */
void main() {
  float way = fract(aSeed.x * 3.0 + uTime * 0.07 * (0.6 + aSeed.y));
  float angle = aSeed.y * 6.28;
  vec3 center;
  float size, alpha;
  if (aSeed.w > 0.45) {
    center = uGiantPosition + vec3(
      cos(angle) * (1.5 + way * 0.9),
      0.22 + way * 0.35,
      sin(angle) * (1.3 + way * 0.7) + 0.3
    );
    size = 1.1 + way * 1.2;
    alpha = 0.40 * smoothstep(0.0, 0.2, way) * (1.0 - way) * uLevel;
  } else {
    center = HAND + vec3(
      cos(angle) * (0.55 + way * 0.6),
      0.05 + way * 0.12,
      sin(angle) * (0.30 + way * 0.25) - 0.25
    );
    size = 0.45 + way * 0.8;
    alpha = 0.34 * smoothstep(0.0, 0.15, way) * (1.0 - way) * uHandLevel;
  }
  center.x += way * 0.5;
  drawBillow(center, size, alpha);
}
