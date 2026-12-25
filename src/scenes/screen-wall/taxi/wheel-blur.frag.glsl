uniform float uPower, uOpacity;
varying vec2 vUv;

void main() {
  vec2 fromHub = vUv * 2.0 - 1.0;
  float radius = length(fromHub);
  float angle = atan(fromHub.y, fromHub.x);
  // the middle of the spokes and the rim are the brightest rings
  float spokes = radius - 0.30;
  float rim = radius - 0.96;
  float light = 0.035 + 0.05 * exp(-spokes * spokes * 39.0) + 0.16 * exp(-rim * rim * 816.0);
  light *= 0.42 * (1.0 + 0.9 * pow(0.5 + 0.5 * cos(angle * 2.0 + 1.1), 6.0));
  float inside = 1.0 - smoothstep(0.985, 1.0, radius);
  gl_FragColor = vec4(vec3(0.94, 0.97, 1.0) * light * uPower, uOpacity * inside);
}
