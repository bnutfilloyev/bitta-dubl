// follows room-light.glsl, which brings lumaOf
#include <classroom_sunlight>

uniform mat4 uWorldToSet;

/** The bake is too coarse for the shadows of the window bars, so the floor gets a sharp sun. */
vec3 sunOnFloor(vec3 baked) {
  vec3 point = (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
  if (point.y >= 0.05) return baked;
  float luma = lumaOf(baked);
  bool isInside = point.x > -5.1;
  // where something stands in the way of the sun the bake is dark
  float sun = isInside ? sunAt(point) * smoothstep(0.04, 0.22, luma) : 0.0;
  vec3 shade = baked * min(1.0, (isInside ? 0.022 : 0.0016) / max(luma, 1e-3));
  vec3 sunny = vec3(0.19, 0.12, 0.062) * (0.75 + 0.5 * valueNoise(vPositionWorld * 7.0));
  return mix(shade, sunny, sun);
}
