// Fire behind the glass. It becomes the fire in front of it, see fire/escaping-fire.ts.
// uStory is how high the flames reach.
#include <studio_flame>

vec3 picture(vec2 p) {
  vec2 q = (p - 0.5) * uSize;
  float reach = 0.42 + uStory * 0.85;
  float behind = flame(vec3(q * 0.96, 0.30), uTime * 0.9 + 3.0, reach * 0.92, 0.0);
  float front = flame(vec3(q, 0.06), uTime, reach, 0.0);
  vec3 color = mix(
    fireColor(behind * 0.62) * 0.55,
    fireColor(front * 1.15 + 0.04),
    smoothstep(-0.02, 0.20, front)
  );

  vec2 rising = q * vec2(22.0, 15.0) + vec2(sin(q.y * 14.0 + uTime) * 0.5, -uTime * 2.6);
  vec2 cell = floor(rising);
  vec2 offset = (vec2(hash12(cell), hash12(cell + 7.0)) - 0.5) * 0.6;
  float spark = 1.0 - smoothstep(0.0, 0.13, length(fract(rising) - 0.5 - offset));
  spark *= step(0.91, hash12(cell + 3.0)) * smoothstep(0.25, 0.75, p.y);
  return vec3(0.012, 0.004, 0.002) + color + vec3(2.2, 0.75, 0.12) * spark;
}
