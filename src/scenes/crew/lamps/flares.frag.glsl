varying vec2 vOffset;
varying vec3 vColor;

void main() {
  float radius = length(vOffset) * 2.0;
  float core = exp(-radius * radius * 9.0);
  float halo = 0.22 * exp(-radius * 3.4) * (1.0 - smoothstep(0.55, 1.0, radius));
  gl_FragColor = vec4(vColor * (core + halo), 1.0);
}
