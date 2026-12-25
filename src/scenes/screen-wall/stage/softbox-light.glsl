uniform vec3 uSoftbox;
/** half its width and depth */
uniform vec2 uSoftboxHalfSize;

/** The large lamp above the car, as a ray sees it. `blur` is how fast its edges get soft. */
vec3 softboxAlong(vec3 from, vec3 ray, float blur) {
  if (ray.y < 0.03) return vec3(0.0);
  float reach = (uSoftbox.y - from.y) / ray.y;
  if (reach < 0.0) return vec3(0.0);
  vec2 fromMiddle = abs(from.xz + ray.xz * reach - uSoftbox.xz);
  float soft = 0.03 + reach * blur;
  vec2 inside = 1.0 - smoothstep(uSoftboxHalfSize - soft, uSoftboxHalfSize + soft, fromMiddle);
  float hotspot = 0.72 + 0.28 * exp(-dot(fromMiddle, fromMiddle) * 0.35);
  return vec3(1.0, 0.955, 0.89) * inside.x * inside.y * hotspot;
}
