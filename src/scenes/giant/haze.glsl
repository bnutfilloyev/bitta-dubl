/** Dust between the lens and things that are far away. */
vec3 haze(vec3 color, float distance) {
  float amount = 1.0 - exp(-max(distance - 3.5, 0.0) * 0.020);
  return mix(color, vec3(0.120, 0.072, 0.016), amount);
}
