#include <value_noise_2d>
#include <studio_flame>
uniform float uTime, uPresence, uEscape, uBrightness;
uniform vec3 uLocalEye, uLowerCorner, uUpperCorner;
varying vec3 vPosition;

/** Where a ray enters and leaves the box. */
vec2 crossBox(vec3 origin, vec3 direction) {
  vec3 inverse = 1.0 / (direction + vec3(equal(direction, vec3(0.0))) * 1e-5);
  vec3 a = (uLowerCorner - origin) * inverse;
  vec3 b = (uUpperCorner - origin) * inverse;
  vec3 first = min(a, b);
  vec3 last = max(a, b);
  return vec2(max(max(first.x, first.y), max(first.z, 0.0)), min(last.x, min(last.y, last.z)));
}

/** The flame as a sheet that leans out of the glass and grows thicker as it rises. */
float fireAt(vec3 p) {
  float height = p.y + 0.28;
  if (height < -0.02) return 0.0;
  float rise = max(height, 0.0);
  float sheet = 0.02 + 0.10 * uEscape + 0.10 * rise * uEscape;
  float thickness = 0.05 + 0.10 * uEscape + 0.06 * rise;
  float depth = (p.z - sheet) / thickness;
  return flame(p, uTime, 0.45 + 1.55 * uEscape, 0.30 * uEscape)
    - depth * depth * 0.42
    - (1.0 - uEscape) * 0.75
    - 0.60 * (1.0 - smoothstep(0.02, 0.30, height))
    - 2.5 * (1.0 - smoothstep(-0.03, 0.07, height));
}

void main() {
  vec3 direction = normalize(vPosition - uLocalEye);
  vec2 way = crossBox(uLocalEye, direction);
  if (way.y <= way.x) discard;

  float stepLength = (way.y - way.x) / float(STEPS);
  // a random start per pixel turns the slices of the volume into fine grain
  float along = way.x + stepLength * hash12(gl_FragCoord.xy + fract(uTime * 7.0) * 61.0);
  float clear = 1.0;
  vec3 color = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    float fire = fireAt(uLocalEye + direction * along);
    along += stepLength;
    if (fire <= 0.0) continue;
    float hidden = 1.0 - exp(-smoothstep(0.0, 0.50, fire) * stepLength * 13.0);
    color += clear * hidden * fireColor(fire * 1.02 + 0.05);
    clear *= 1.0 - hidden;
    if (clear < 0.03) break;
  }
  gl_FragColor = vec4(color * uPresence * uBrightness * 1.15, (1.0 - clear) * uPresence * 0.92);
}
