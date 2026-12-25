/** The set was lit evenly from the front. Less of it there and at the edges, so the sun leads. */
float dimEdges(vec3 point) {
  return mix(0.42, 1.0, smoothstep(3.4, 6.6, -point.z))
    * mix(0.55, 1.0, 1.0 - smoothstep(2.4, 4.3, point.x));
}

/** Holds bright light below `limit`. */
vec3 soften(vec3 light, float limit) {
  return light * limit / (limit + max(light.r, max(light.g, light.b)));
}

/** Two places were baked too bright: the beams next to a lamp and the fire in the stove. */
void correctRoom(inout vec3 light, inout vec3 albedo, vec3 point, float houseShadow) {
  light *= houseShadow * dimEdges(point);
  if (point.y > 2.62) light = soften(light, 0.05);
  else if (length(point - vec3(-2.98, 0.30, -8.55)) < 0.42) light = soften(light, 0.70);
}

/** Makes the lime wash darker and warmer, the clay a little brighter, and puts stains on both. */
void correctWall(inout vec3 light, inout vec3 albedo, vec3 point, float houseShadow) {
  float lime = smoothstep(0.72, 1.02, albedo.b / max(albedo.r, 1e-3));
  vec3 paint = mix(vec3(1.10, 1.06, 1.0), vec3(0.90, 0.84, 0.78), lime);
  paint *= 0.80 + 0.40 * fbm(point * vec3(1.1, 0.55, 1.1) + 3.0);
  light *= dimEdges(point) * paint;
  albedo *= paint;
}

void correctThings(inout vec3 light, inout vec3 albedo, vec3 point, float houseShadow) {
  light *= dimEdges(point);
}

void correctBench(inout vec3 light, inout vec3 albedo, vec3 point, float houseShadow) {
  light *= houseShadow;
}
