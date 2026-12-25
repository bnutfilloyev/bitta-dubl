#include <value_noise>
uniform float uTime, uIntensity;
varying vec2 vUv;

void main() {
  float height = vUv.y;
  float slowSway = fbm(vec3(height * 2.6 - uTime * 0.42, 1.7, uTime * 0.07)) - 0.5;
  float fastSway = fbm(vec3(height * 7.0 - uTime * 0.9, 5.1, uTime * 0.1)) - 0.5;
  float x = vUv.x - 0.5 + (slowSway * 0.95 + fastSway * 0.28) * height;

  float strand = exp(-pow(abs(x * (11.0 - 6.5 * height)), 2.0));
  float wisps = fbm(vec3(x * 7.0, height * 5.0 - uTime * 0.7, uTime * 0.16));
  float alpha = strand * smoothstep(0.30, 0.72, wisps);
  alpha *= smoothstep(0.0, 0.08, height) * (1.0 - smoothstep(0.35, 1.0, height));
  gl_FragColor = vec4(vec3(1.0, 0.90, 0.76) * alpha * uIntensity, 1.0);
}
