#include <mayors_chair_points>
attribute float aSeed;
uniform vec3 uImpact;
uniform float uWaveRadius;

const vec3 GREEN = vec3(0.12, 1.0, 0.38);
const vec3 GOLD = vec3(1.2, 0.85, 0.25);

void main() {
  float behindWave = uWaveRadius * 1.12 - length(position - uImpact) - aSeed * 0.9;
  float brightness = smoothstep(-0.25, 0.05, behindWave)
    * exp(-max(behindWave, 0.0) * (0.45 + aSeed * 1.3));

  // it rises from its surface in a narrow spiral
  vec3 rise = vec3(
    0.08 * sin(aSeed * 90.0 + behindWave * 2.0),
    behindWave * (0.25 + aSeed * 0.5),
    0.08 * cos(aSeed * 70.0 + behindWave * 2.0)
  );
  vec4 view = modelViewMatrix * vec4(position + rise * step(0.0, behindWave), 1.0);

  float twinkle = 0.6 + 0.4 * sin(uTime * 9.0 + aSeed * 300.0);
  vColor = mix(GREEN, GOLD, step(0.80, aSeed)) * brightness * uLevel * 2.6 * twinkle
    * smoothstep(0.25, 1.2, -view.z);
  gl_PointSize = clamp(pointSize(0.012 + 0.026 * aSeed * aSeed, view) + 1.0, 1.0, 20.0);
  gl_Position = brightness < 0.01 ? OFF_SCREEN : projectionMatrix * view;
}
