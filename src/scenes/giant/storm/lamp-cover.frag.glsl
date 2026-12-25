uniform sampler2D uNoise;
uniform float uTime, uPower, uLevel;
varying vec2 vCorner;

void main() {
  vec2 uv = vCorner * vec2(0.17, 0.15) + vec2(0.3 - uTime * 0.010, 0.7);
  uv += texture2D(uNoise, uv * 0.8).ra * 0.14;
  float clouds = texture2D(uNoise, uv).r;
  float towardsLamp = texture2D(uNoise, uv + vec2(0.02, 0.028)).r;
  float light = clamp(0.40 + (clouds - towardsLamp) * 2.6, 0.0, 1.0);
  vec3 color = mix(vec3(0.030, 0.027, 0.0055), vec3(0.165, 0.145, 0.021), light * light * 1.15);
  float alpha = 1.0 - smoothstep(0.66, 1.0, length(vCorner) + (clouds - 0.5) * 0.34);
  gl_FragColor = vec4(color * uPower, alpha * uLevel);
}
