/** A bubble drawn on a point. x: its rim, y: two reflections, z: the whole disc. */
vec3 bubbleAt(vec2 pointCoord) {
  vec2 p = pointCoord * 2.0 - 1.0;
  float radius = length(p);
  float rim = smoothstep(0.62, 0.93, radius) * (1.0 - smoothstep(0.95, 1.0, radius));
  float upper = 1.0 - smoothstep(0.0, 0.30, length(p - vec2(-0.36, -0.42)));
  float lower = 1.0 - smoothstep(0.0, 0.20, length(p - vec2(0.40, 0.46)));
  return vec3(rim, upper + 0.45 * lower, 1.0 - smoothstep(0.94, 1.0, radius));
}
