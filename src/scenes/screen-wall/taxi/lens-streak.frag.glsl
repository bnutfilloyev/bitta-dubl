uniform float uIntensity;
varying vec2 vPlace;

void main() {
  vec2 away = abs(vPlace);
  float taper = max(1.0 - away.x, 0.0);
  float squared = away.y * away.y;
  float line = exp(-squared * 2600.0) * taper * taper * taper;
  float halo = 0.16 * exp(-squared * 160.0) * taper * taper * taper * taper;
  vec3 color = mix(vec3(1.0, 0.90, 0.74), vec3(0.34, 0.55, 1.0), smoothstep(0.0, 0.22, away.x));
  gl_FragColor = vec4(color * (line + halo) * uIntensity, 1.0);
}
