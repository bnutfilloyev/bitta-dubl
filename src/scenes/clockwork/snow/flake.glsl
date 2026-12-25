attribute float aSeed;
/** goes with the scroll, backwards too */
uniform float uFilmTime;
uniform float uTime, uCanvasHeight;
varying float vBrightness;
/** 0 = a small sharp flake, 1 = a large one close to the lens */
varying float vNearness;

/** Two more random numbers for each flake, so that a large one is not always a fast one. */
float speedSeed() {
  return fract(aSeed * 17.31);
}
float sizeSeed() {
  return fract(aSeed * 41.7);
}

void drawFlake(vec3 flake, float light) {
  // the only thing that moves while the scroll stands still
  vec3 tremble = 0.010 * vec3(
    sin(uTime * 1.1 + aSeed * 61.0),
    cos(uTime * 0.9 + aSeed * 43.0),
    sin(uTime * 0.8 + aSeed * 29.0)
  );
  vec4 view = modelViewMatrix * vec4(flake + tremble, 1.0);
  float depth = max(-view.z, 0.05);
  float metres = 0.0085 + 0.0125 * sizeSeed() * sizeSeed();
  float pixels = metres * uCanvasHeight * projectionMatrix[1][1] * 0.5 / depth;

  vNearness = clamp((pixels - 7.0) / 16.0, 0.0, 1.0);
  vBrightness = light * (0.55 + 0.6 * speedSeed()) * smoothstep(0.25, 1.1, depth)
    * min(1.0, pixels / 2.2) * mix(1.0, 0.34, vNearness);
  gl_PointSize = clamp(pixels, 2.2, 30.0);
  gl_Position = projectionMatrix * view;
}
