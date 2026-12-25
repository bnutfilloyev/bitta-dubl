varying vec3 vColor;
varying float vNearness;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float sharp = pow(max(1.0 - radius, 0.0), 1.6);
  float blurred = 1.0 - smoothstep(0.35, 1.0, radius);
  gl_FragColor = vec4(vColor * mix(sharp, blurred, vNearness), 1.0);
}
