/** white = holes that let the light through, dark = threads */
uniform sampler2D uLace;
uniform float uTime, uPower;
varying vec2 vUv;

void main() {
  float sway = sin(uTime * 0.6) * 0.25 * (1.0 - vUv.y);
  float across = vUv.x * 38.0 + sin(vUv.y * 3.0 + vUv.x * 5.0) * 1.1 + sway;
  float fold = 0.5 + 0.5 * sin(across);
  float lace = texture2D(uLace, vec2(vUv.x + cos(across) * 0.007, vUv.y)).r;

  // a lamp stands in the room behind it
  vec2 fromLamp = (vUv - vec2(0.42, 0.60)) * vec2(1.3, 1.0);
  float glow = exp(-dot(fromLamp, fromLamp) * 4.2);
  vec3 color = mix(vec3(0.62, 0.23, 0.055), vec3(1.0, 0.60, 0.22), glow) * (0.34 + glow);
  color *= mix(0.24, 1.0, lace) * mix(0.58, 1.12, pow(max(fold, 0.0), 0.8));
  color *= smoothstep(0.0, 0.03, vUv.x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
  gl_FragColor = vec4(color * uPower, 1.0);
}
