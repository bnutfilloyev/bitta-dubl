uniform float uLit, uPower;
varying vec3 vNormalWorld;

void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 dark = vec3(0.20, 0.155, 0.085) * (0.35 + 0.45 * max(normal.y, 0.0) + 0.2 * normal.x);
  // the tube inside is nearest to the upright sides
  float upright = 1.0 - smoothstep(0.0, 0.9, abs(normal.y));
  vec3 lit = vec3(1.0, 0.60, 0.13) * (1.5 + 1.6 * upright);
  gl_FragColor = vec4(mix(dark, lit, uLit) * uPower, 1.0);
}
