uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vOffset;

void main() {
  float radius = length(vOffset) * 2.0;
  float core = exp(-radius * radius * 9.0);
  float halo = 0.25 * exp(-radius * 3.5) * (1.0 - smoothstep(0.6, 1.0, radius));
  gl_FragColor = vec4(uColor * uIntensity * (core + halo), 1.0);
}
