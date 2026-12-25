#include <mayors_chair_wave>
uniform float uFilmTime;

/** The painted windows are known by their warm colour. They are dim until the wave comes. */
vec3 wakeCity(vec3 light) {
  float window = smoothstep(0.05, 0.22, light.r - light.b * 1.5);
  float litAt = reachedAt(length(positionInSet() - uImpact))
    + 0.045 * hash13(floor(vPositionWorld * 3.3));
  float lit = smoothstep(litAt, litAt + 0.02, uFilmTime);
  float level = mix(0.34, 2.1 + 0.35 * sin(uTime * 1.7 + vPositionWorld.x * 9.0), lit);
  // the upper edge of the cloth goes over into the live sky
  float edge = 1.0 - smoothstep(3.9, 5.15, vPositionWorld.y);
  return light * mix(1.0, level, window) * edge;
}
