/** The window of a 3D program: a stage with a grid, a panel with sliders, a timeline. */
uniform float uTime, uPower, uLevel;
varying vec2 vUv;

const float TIMELINE_TOP = 0.12;
const float PANEL_LEFT = 0.80;
const float SLIDER_LEFT = 0.825;
const float SLIDER_LENGTH = 0.15;

float box(vec2 lowerLeft, vec2 upperRight) {
  vec2 inside = step(lowerLeft, vUv) * step(vUv, upperRight);
  return inside.x * inside.y;
}

float gridLines(vec2 p, float width) {
  vec2 fromLine = abs(fract(p) - 0.5);
  return smoothstep(0.5 - width, 0.5, max(fromLine.x, fromLine.y));
}

vec3 stage() {
  float fromCenter = length((vUv - vec2(0.42, 0.5)) * vec2(1.5, 1.0));
  vec3 color = mix(vec3(0.026, 0.045, 0.062), vec3(0.010, 0.016, 0.024),
    smoothstep(0.1, 1.3, fromCenter));
  float belowHorizon = 0.62 - vUv.y;
  if (belowHorizon <= 0.02) return color;
  float depth = 0.09 / belowHorizon;
  vec2 onFloor = vec2((vUv.x - 0.42) * depth * 9.0, depth * 4.0 + uTime * 0.05);
  return color + vec3(0.05, 0.12, 0.15) * gridLines(onFloor, 0.07 * max(1.0, depth * 0.8))
    * smoothstep(0.02, 0.2, belowHorizon);
}

vec3 sliders() {
  vec3 color = vec3(0.018, 0.021, 0.026);
  for (int i = 0; i < 7; i++) {
    vec2 from = vec2(SLIDER_LEFT, 0.888 - float(i) * 0.085);
    vec2 size = vec2(SLIDER_LENGTH, 0.016);
    float value = 0.25 + 0.6 * fract(sin(float(i) * 12.9) * 43.7);
    float isActive = i == 2 ? 1.6 : 0.35;
    color += vec3(0.05, 0.09, 0.11) * box(from, from + size);
    color += vec3(0.55, 0.30, 0.08) * isActive * box(from, from + size * vec2(value, 1.0));
  }
  return color;
}

vec3 timeline() {
  float playhead = 0.03 + 0.74 * fract(uTime * 0.06);
  return vec3(0.015, 0.018, 0.022)
    + vec3(0.06, 0.10, 0.12) * box(vec2(0.03, 0.045), vec2(0.77, 0.075))
    + vec3(0.9, 0.45, 0.10) * box(vec2(playhead, 0.02), vec2(playhead + 0.004, 0.10));
}

void main() {
  vec3 color = vUv.y <= TIMELINE_TOP ? timeline() : vUv.x >= PANEL_LEFT ? sliders() : stage();
  float scanLines = 0.93 + 0.07 * sin(vUv.y * 700.0);
  gl_FragColor = vec4(color * scanLines * uLevel * uPower, 1.0);
}
