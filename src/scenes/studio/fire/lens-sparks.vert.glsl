#include <off_screen>

uniform float uTime, uFilmTime, uLevel, uCanvasHeight;
varying float vBrightness;

void main() {
  // the attribute holds three random numbers, 0..1
  vec3 seed = position;
  float flight = fract(seed.x + uTime * 0.035 * (0.6 + seed.y) + uFilmTime * 0.5);
  vec3 spark = vec3(
    1.4 + 7.0 * flight,
    0.75 + 2.1 * seed.y + 0.10 * sin(uTime * 0.7 + seed.x * 40.0),
    -3.4 + 4.6 * seed.z + 0.12 * sin(uTime * 0.5 + seed.y * 50.0)
  );
  vec4 view = modelViewMatrix * vec4(spark, 1.0);
  float depth = max(-view.z, 0.05);
  float nearLens = smoothstep(0.45, 0.9, depth) * (1.0 - smoothstep(1.2, 2.5, depth));
  float twinkle = 0.5 + 0.5 * sin(uTime * (1.0 + seed.x * 2.0) + seed.z * 50.0);
  vBrightness = uLevel * nearLens * twinkle
    * smoothstep(0.0, 0.12, flight) * (1.0 - smoothstep(0.88, 1.0, flight));

  float size = (0.016 + 0.040 * seed.z * seed.x) / depth * 1.5;
  gl_PointSize = clamp(size, 0.018, 0.11) * uCanvasHeight;
  gl_Position = vBrightness > 0.002 ? projectionMatrix * view : OFF_SCREEN;
}
