uniform sampler2D uNoise;
uniform float uTime, uPresence;
varying vec2 vUv;
varying vec2 vNoiseOffset;
varying float vDensity;

void main() {
  float radius = length(vUv - 0.5) * 2.0;
  vec2 up = vec2(uTime * 0.012, -uTime * 0.018);
  vec2 down = vec2(-uTime * 0.02, uTime * 0.01);
  float smoke = texture2D(uNoise, vUv * 0.42 + vNoiseOffset + up).a
    * texture2D(uNoise, vUv * 0.75 - vNoiseOffset.yx + down).g;
  float alpha = (1.0 - smoothstep(0.1, 1.0, radius)) * smoothstep(0.10, 0.55, smoke);
  gl_FragColor = vec4(vec3(0.62, 0.145, 0.022) * alpha * vDensity * uPresence * 0.13, 1.0);
}
