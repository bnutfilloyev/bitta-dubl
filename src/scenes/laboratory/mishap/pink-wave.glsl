/** in world space */
uniform vec3 uWaveCenter;
uniform vec3 uWaveColor;
uniform float uWaveRadius, uWaveStrength;

/** Behind the ragged front of the wave everything is pink, the front itself glows. */
vec3 repaint(vec3 light, vec3 point) {
  if (uWaveStrength <= 0.001) return light;
  float radius = length(point - uWaveCenter) + fbm(point * 1.8) * 1.1;
  float hasPassed = 1.0 - smoothstep(uWaveRadius - 0.35, uWaveRadius, radius);
  float front = exp(-abs(radius - uWaveRadius) * 9.0);
  float luminance = dot(light, vec3(0.3, 0.6, 0.1));
  light = mix(light, uWaveColor * luminance * 1.9, hasPassed * uWaveStrength);
  return light + uWaveColor * front * uWaveStrength * luminance * 1.2;
}
