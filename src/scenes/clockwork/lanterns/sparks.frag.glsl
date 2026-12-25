uniform float uIntensity;
varying float vBrightness;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float spot = exp(-radius * radius * 4.5) * (1.0 - smoothstep(0.7, 1.0, radius));
  gl_FragColor = vec4(vec3(3.2, 1.5, 0.42) * uIntensity * vBrightness * spot, 1.0);
}
