#include <clockwork_sun_projection>

/** Red: what the dial and the wheels let through. Green: what the gallery lets through. */
uniform sampler2D uSunMask;

/** How much sun reaches a point of the set. A higher `blur` gives a wider penumbra. */
float sunAt(vec3 point, float blur) {
  vec2 mask = textureLod(uSunMask, projectOnMask(point) * 0.5 + 0.5, blur).rg;
  float inFrontOfGallery = smoothstep(-6.75, -6.45, point.z);
  return mask.r * mix(1.0, mask.g, inFrontOfGallery);
}
