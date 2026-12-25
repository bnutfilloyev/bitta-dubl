#include <value_noise>
#include <value_noise_2d>
uniform vec3 uImpact;
uniform float uTime, uLevel, uWaveRadius, uPainted;
varying vec3 vPosition;

/** On a grid, with a star in about every fifth cell. */
float stars(vec2 p) {
  p *= 3.1;
  vec2 cell = floor(p);
  float chance = hash13(vec3(cell, 1.0));
  float size = hash13(vec3(cell, 5.0));
  vec2 center = (vec2(size, hash13(vec3(cell, 9.0))) - 0.5) * 0.7;
  vec2 offset = fract(p) - 0.5 - center;
  float twinkle = 0.75 + 0.25 * sin(uTime * (1.0 + size * 2.0) + chance * 90.0);
  return step(0.80, chance) * exp(-dot(offset, offset) * mix(900.0, 260.0, size * size))
    * (0.5 + 0.5 * size) * twinkle;
}

/** A curtain of northern light with a waving lower edge. */
vec3 greenVeil(vec2 p) {
  float wave = valueNoise2d(vec2(p.x * 0.42 + uTime * 0.018, uTime * 0.03 + 1.0));
  float lowerEdge = 3.55 + 2.0 * wave + 0.35 * sin(p.x * 0.9 + uTime * 0.05);
  float rays = 0.16
    + 2.2 * valueNoise2d(vec2(p.x * 3.8 + wave * 6.0, uTime * 0.10 + 4.0))
      * valueNoise2d(vec2(p.x * 1.2 - uTime * 0.04, 8.5));
  float height = p.y - lowerEdge;
  float brightness = smoothstep(-1.1, 0.7, height + 0.5 * (rays - 0.6))
    * exp(-max(height, 0.0) * mix(0.85, 0.40, wave)) * rays;
  vec3 color = mix(vec3(0.26, 1.0, 0.20), vec3(0.02, 0.55, 0.36), clamp(height * 0.45, 0.0, 1.0));
  return color * brightness;
}

void main() {
  float inside = (1.0 - smoothstep(5.4, 8.3, abs(vPosition.x)))
    * (1.0 - smoothstep(9.0, 11.9, vPosition.y));
  if (inside < 0.004) discard;

  float aboveCity = smoothstep(3.5, 5.2, vPosition.y);
  vec3 color = vec3(0.72, 1.0, 0.80) * stars(vPosition.xy) * aboveCity * (0.55 + 0.5 * uPainted);
  if (uPainted > 0.003) {
    float reached = smoothstep(0.0, 2.2, uWaveRadius + 1.2 - length(vPosition - uImpact));
    color += greenVeil(vPosition.xy) * reached * uPainted * 0.22;
  }
  gl_FragColor = vec4(color * inside * uLevel, 1.0);
}
