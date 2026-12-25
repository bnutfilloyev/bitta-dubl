uniform sampler2D uNoise;
uniform float uTime, uPower, uLevel;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  float x = vPosition.x;
  float y = vPosition.y;
  vec2 uv = vec2(vUv.x * 1.55, vUv.y * 0.77);
  vec4 bend = texture2D(uNoise, uv * 0.7 + vec2(-uTime * 0.006, uTime * 0.002));
  vec2 largeUv = uv + bend.ra * 0.16 + vec2(-uTime * 0.011, -uTime * 0.003);
  vec4 large = texture2D(uNoise, largeUv);
  vec4 small = texture2D(uNoise, uv * 2.7 + bend.ar * 0.20 - vec2(uTime * 0.021, uTime * 0.004));
  float clouds = large.r * 0.62 + small.r * 0.38;

  float side = smoothstep(0.78, 0.99, abs(x) / 7.45);
  float top = smoothstep(4.3, 6.5, y + (clouds - 0.5) * 2.2);
  float middle = smoothstep(0.44, 0.80, clouds) * 0.52 * smoothstep(0.7, 2.4, y);
  float alpha = max(max(top, side), middle)
    * smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.95, 1.0, vUv.x));

  // the storm glows red at the left and yellow-green at the right, as on the cloth
  float towardsLamp = texture2D(uNoise, largeUv + vec2(0.022, 0.03)).r;
  float light = clamp(0.40 + (large.r - towardsLamp) * 2.6 + (small.g - 0.5) * 0.30, 0.0, 1.0);
  vec3 dark = mix(vec3(0.020, 0.011, 0.0035), vec3(0.040, 0.037, 0.007), smoothstep(-3.0, 4.0, x));
  vec3 bright = mix(vec3(0.150, 0.072, 0.012), vec3(0.215, 0.195, 0.026), smoothstep(-2.0, 4.5, x));
  vec3 color = mix(dark, bright, light * light * 1.15);
  color += vec3(0.125, 0.070, 0.013) * exp(-max(y, 0.0) * 1.1) * side;
  color *= mix(1.0, 0.10, smoothstep(6.0, 8.8, y));
  gl_FragColor = vec4(color * uPower, alpha * uLevel);
}
