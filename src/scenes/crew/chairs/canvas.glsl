varying float vBulge;

/** The names have to stay readable, so the brightest cloth is held back. */
vec3 canvasLight(vec3 light) {
  light *= 1.0 + vBulge * 0.10;
  return light / (1.0 + 0.34 * dot(light, vec3(0.3, 0.5, 0.2)));
}
