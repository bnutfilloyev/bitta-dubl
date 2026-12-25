varying vec3 vColor;

void main() {
  float disc = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
  gl_FragColor = vec4(vColor * disc * disc, 1.0);
}
