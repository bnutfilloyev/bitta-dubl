varying float vBrightness;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float disc = (1.0 - smoothstep(0.45, 1.0, radius)) * (0.8 + 0.2 * smoothstep(0.2, 0.7, radius));
  gl_FragColor = vec4(vec3(1.4, 0.34, 0.040) * disc * vBrightness * 0.075, 1.0);
}
