uniform float uIntensity, uGold;
varying float vBrightness;
varying float vNearness;

void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float disc = 1.0 - smoothstep(mix(0.15, 0.62, vNearness), 1.0, radius);
  vec3 color = mix(vec3(0.66, 0.88, 1.0), vec3(1.0, 0.66, 0.26), uGold);
  gl_FragColor = vec4(color * uIntensity * vBrightness * disc, 1.0);
}
