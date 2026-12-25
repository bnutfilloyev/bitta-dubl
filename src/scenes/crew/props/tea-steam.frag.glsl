#include <value_noise>
uniform float uTime, uIntensity;
varying vec2 vUv;
varying float vGlass;

void main() {
  float height = vUv.y;
  float sway = valueNoise(vec3(height * 2.8 - uTime * 0.45, vGlass * 9.0 + 1.7, uTime * 0.08));
  float x = vUv.x - 0.5 + (sway - 0.5) * 0.9 * height;
  float strand = exp(-pow(abs(x) * (10.0 - 5.5 * height), 2.0));
  float wisps = fbm(vec3(x * 6.0, height * 5.0 - uTime * 0.7, uTime * 0.16 + vGlass * 3.0));
  float alpha = strand * smoothstep(0.0, 0.08, height) * (1.0 - smoothstep(0.3, 1.0, height))
    * smoothstep(0.30, 0.72, wisps);
  gl_FragColor = vec4(vec3(1.0, 0.84, 0.62) * alpha * uIntensity, 1.0);
}
