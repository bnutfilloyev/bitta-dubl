#include <value_noise>
uniform vec3 uColor;
uniform float uLevel, uTime;
varying vec2 vUv;
varying vec3 vPositionWorld;

void main() {
  float across = abs(vUv.x - 0.5) * 2.0;
  // 0 under the lamp, 1 at the end that is nearest to the eye
  float along = 1.0 - vUv.y;
  float ripples = valueNoise(vec3(vPositionWorld.xz * 5.0, uTime * 0.12));
  float wet = smoothstep(0.30, 0.62, fbm(vec3(vPositionWorld.xz * 1.3, 3.0)) + 0.12);
  float brightness = exp(-across * across * 5.0)
    * smoothstep(0.0, 0.08, along) * pow(clamp(1.0 - along, 0.0, 1.0), 1.6)
    * (0.35 + 0.9 * ripples) * mix(0.18, 1.0, wet);
  gl_FragColor = vec4(uColor * uLevel * brightness, 1.0);
}
