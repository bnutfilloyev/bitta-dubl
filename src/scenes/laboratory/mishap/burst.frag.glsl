uniform sampler3D uNoise;
/** uGrown: 0..1, how far the ring has come. uFlash: 1 at the mishap, then it fades. */
uniform float uGrown, uFlash, uPresence;
varying vec2 vPlace;

vec3 rays(float radius, float unevenness) {
  float strength = pow(clamp((unevenness - 0.42) * 2.6, 0.0, 1.0), 2.2);
  strength *= exp(-radius * (1.5 + uGrown * 1.5)) * smoothstep(0.02, 0.22, radius);
  return vec3(1.0, 0.40, 0.66) * strength * 2.6;
}

/** The ring. Red, green and blue run a little apart, as in a cheap lens. */
vec3 shockRing(float radius, float unevenness) {
  float left = 1.0 - uGrown;
  float ring = 0.10 + 2.5 * (1.0 - pow(left, 1.9)) + (unevenness - 0.5) * 0.10 * uGrown;
  vec3 rings = ring - vec3(0.0, 0.003 + 0.005 * uGrown, 0.006 + 0.010 * uGrown);
  vec3 offset = (radius - rings) / (0.010 + 0.030 * uGrown);
  float trail = 0.22 * exp(-abs(radius - ring) * (16.0 - 8.0 * uGrown)) * step(radius, ring);
  vec3 strength = (exp(-offset * offset) + trail) * pow(left, 1.6);
  return strength * smoothstep(0.30, 0.62, unevenness) * vec3(1.5, 0.42, 1.05) * 2.1;
}

vec3 streak() {
  float strength = exp(-abs(vPlace.y) * (48.0 + 60.0 * uGrown)) * exp(-abs(vPlace.x) * 1.15);
  return vec3(1.0, 0.62, 0.85) * strength * 1.5;
}

vec3 core(float radius) {
  vec3 color = mix(vec3(1.0, 0.55, 0.75), vec3(0.85, 1.0, 0.78), exp(-uGrown * 40.0));
  return color * exp(-radius * radius * (9.0 + 30.0 * uGrown)) * 2.4;
}

void main() {
  float radius = length(vPlace);
  vec2 direction = vPlace / max(radius, 1e-3);
  float unevenness = texture(uNoise, vec3(direction * 0.55, 0.21 + uGrown * 0.10)).r * 0.55
    + texture(uNoise, vec3(direction * 1.9, 0.6)).g * 0.45;
  vec3 light = (rays(radius, unevenness) + streak() + core(radius)) * uFlash
    + shockRing(radius, unevenness);
  gl_FragColor = vec4(max(light, 0.0) * uPresence, 1.0);
}
