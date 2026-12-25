uniform float uIntensity, uFlicker, uTime, uPink;
varying vec2 vPlace;
flat varying float vNumber;

void main() {
  float across = abs(vPlace.y);
  float glare = (1.0 - smoothstep(0.13, 0.19, across)) * 2.6;
  glare += exp(-across * across * 40.0) * 0.6;
  glare += exp(-across * 4.6) * 0.20 * (1.0 - smoothstep(0.6, 1.0, across));
  float ends = 1.0 - smoothstep(0.88, 1.0, abs(vPlace.x));

  // every tube rolls its own dice 17 times a second
  float dice = fract(sin(floor(uTime * 17.0) * 12.99 + vNumber * 4.1) * 437.5);
  float flicker = 1.0 - uFlicker * step(0.55, dice);
  vec3 color = mix(vec3(0.16, 0.85, 1.0), vec3(1.0, 0.14, 0.58), uPink);
  gl_FragColor = vec4(color * glare * ends * uIntensity * flicker, 1.0);
}
