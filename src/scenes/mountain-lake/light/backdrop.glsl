#include <mountain_lake_measures>

uniform float uDawn;

/** Where the painted cloth hangs at x. */
float backdropZ(float x) {
  float side = x / (BACKDROP_WIDTH / 2.0);
  return BACKDROP_CURVE * side * side - BACKDROP_DISTANCE;
}

/** Height on the cloth: 0 at its foot, 1 at its top. */
float heightOnBackdrop(float y) {
  return (y - BACKDROP_BOTTOM) / BACKDROP_HEIGHT;
}

/** How far a ray runs to the cloth. The cloth is curved, so it takes a few steps to find it. */
float distanceToBackdrop(vec3 from, vec3 ray, int steps) {
  float reach = 0.0;
  for (int i = 0; i < steps; i++) {
    float z = backdropZ(from.x + ray.x * reach);
    reach = clamp((z - from.z) / min(ray.z, -0.05), 0.0, 40.0);
  }
  return reach;
}

/** The cloth is lit from its foot. Dawn glows on the left, and the snow of the peaks turns rose. */
vec3 lightBackdrop(vec3 paint, float x, float height) {
  float luma = dot(paint, vec3(0.3, 0.6, 0.1));
  float lamps = (1.0 - 0.46 * smoothstep(0.55, 1.08, height))
    * (1.0 - 0.42 * smoothstep(3.6, 8.2, abs(x + 0.6)));
  float glow = exp(-pow(abs(x + 4.3) / 3.6, 2.0) - pow(abs(height - 0.60) / 0.13, 2.0));
  float snow = smoothstep(0.055, 0.17, luma) * smoothstep(-2.5, 1.5, x)
    * smoothstep(0.44, 0.52, height) * (1.0 - smoothstep(0.74, 0.84, height));
  return paint * lamps * mix(vec3(1.0), vec3(1.10, 0.94, 0.98), uDawn)
    + uDawn * (vec3(0.115, 0.040, 0.034) * glow + luma * vec3(0.95, 0.20, 0.17) * snow);
}
