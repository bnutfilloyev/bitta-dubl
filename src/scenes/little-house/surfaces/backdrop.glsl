/** 0..1, the sky warms up behind the door */
uniform float uSunrise;
uniform float uDusk;

vec3 paintSky(vec3 light) {
  float aboveHorizon = (vPositionWorld.y - 1.42) / 0.62;
  float horizon = exp(-aboveHorizon * aboveHorizon);
  light *= mix(vec3(0.62, 0.80, 1.05), vec3(1.28, 1.10, 0.96), uSunrise);
  light += light * vec3(1.5, 0.75, 0.18) * horizon * uSunrise * 0.8;
  return light * mix(vec3(1.0), vec3(0.62, 0.62, 1.25), uDusk);
}
