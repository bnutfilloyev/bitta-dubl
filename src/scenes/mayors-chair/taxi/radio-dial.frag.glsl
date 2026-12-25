uniform float uLevel;
/** place of the needle on the scale, 0..1 */
uniform float uNeedle;
varying vec2 vUv;

/** `count` thin lines side by side. */
float ticks(float count, float thin, float thick) {
  return 1.0 - smoothstep(thin, thick, abs(fract(vUv.x * count) - 0.5));
}

void main() {
  float inside = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x))
    * smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
  float scale = ticks(22.0, 0.08, 0.16) * step(0.62, vUv.y)
    + ticks(5.5, 0.05, 0.10) * step(0.4, vUv.y);
  float needle = 1.0 - smoothstep(0.004, 0.014, abs(vUv.x - uNeedle));
  vec3 color = vec3(1.0, 0.55, 0.14) * (0.55 - 0.42 * min(scale, 1.0))
    + vec3(1.6, 0.25, 0.06) * needle;
  gl_FragColor = vec4(color * inside * uLevel * 2.4, 1.0);
}
