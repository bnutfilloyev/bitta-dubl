/** How much of a point belongs to the carpet, 0..1. */
struct Carpet {
  /** the red field, known by its place */
  float field;
  /** the red of the field and of the gold border, where it is known by its colour */
  float red;
};

Carpet carpetAt(vec3 light) {
  vec3 point = positionInSet();
  float upwards = abs(normalize(vNormalWorld).y);
  float low = 1.0 - smoothstep(0.17, 0.23, point.y);
  float field = low
    * (1.0 - smoothstep(0.676, 0.688, abs(point.z + 5.92)))
    * step(abs(point.x - 0.62), 3.17)
    * step(0.6, upwards);
  float red = smoothstep(1.7, 3.2, light.r / (light.g + 0.002));
  return Carpet(field, max(field, low * smoothstep(0.25, 0.55, upwards) * red));
}

/** The carpet stays a deep red in light and in shadow. */
vec3 deepRed(vec3 light, Carpet carpet) {
  vec3 red = dot(light, vec3(0.5, 0.4, 0.1)) * vec3(1.9, 0.27, 0.25);
  light = mix(light, red, carpet.field * 0.9);
  if (carpet.red <= 0.01) return light;
  float pile = 0.72 + 0.56 * valueNoise2d(positionInSet().xz * 140.0);
  return light * mix(vec3(1.0), vec3(0.62, 0.36, 0.42) * pile, carpet.red);
}

/** Once more at the end, because the live lamps and the spotlight make the red too bright. */
vec3 dampRed(vec3 light, Carpet carpet) {
  return light * mix(vec3(1.0), vec3(0.74, 0.40, 0.42), carpet.red);
}
