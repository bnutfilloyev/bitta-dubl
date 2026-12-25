uniform float uIntensity;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float bulb = exp(-radius * radius * 46.0) * 2.2;
  float glare = exp(-radius * 5.0) * 0.16 * (1.0 - smoothstep(0.5, 1.0, radius));
  gl_FragColor = vec4(vec3(1.0, 0.66, 0.36) * (bulb + glare) * uIntensity, 1.0);
}
