#include <off_screen>
#include <studio_river>
/** four random numbers, 0..1 */
attribute vec4 aSeed;
/** where the ember breaks loose, relative to the start of the river */
attribute vec3 aBirth;
uniform float uTime, uPresence, uFilmTime, uTail, uHead;
/** size of a CSS pixel at a distance of one metre */
uniform float uPixel;
/** extra length of the streaks while the visitor scrolls */
uniform float uStretch;
varying vec3 vColor;
varying float vAcross, vAlong, vLength;

const vec3 DARK_RED = vec3(1.7, 0.17, 0.016);
const vec3 ORANGE = vec3(3.2, 0.66, 0.05);
const vec3 YELLOW = vec3(4.4, 1.75, 0.34);

vec3 emberAt(float place) {
  place = max(place, 0.0);
  float loose = smoothstep(0.0, 0.26, place);
  vec3 p = riverAt(place) + aBirth * (1.0 - loose);

  // round the middle of the river, in wider and wider turns
  float angle = aSeed.x * 6.283 + place * (5.0 + 7.0 * aSeed.w) + uTime * 0.22;
  float radius = (0.10 + 1.15 * sqrt(place)) * (0.12 + 0.88 * aSeed.y * sqrt(aSeed.y)) * loose;
  p += vec3(
    0.35 * sin(angle * 0.7 + aSeed.z * 9.0),
    0.72 * sin(angle),
    1.10 * cos(angle)
  ) * radius;

  // a few rise high, the others sink slowly
  p.y += step(0.86, aSeed.w) * loose * place * 2.6 * aSeed.z;
  p.y -= 0.22 * place * place * (1.0 - aSeed.z);

  float flutter = 0.045 + 0.24 * place;
  p += flutter * vec3(
    sin(place * 37.0 + aSeed.x * 40.0 + uTime * 0.6),
    sin(place * 43.0 + aSeed.y * 37.0 + uTime * 0.8),
    cos(place * 33.0 + aSeed.z * 43.0 + uTime * 0.7)
  );
  p += flutter * 0.4 * vec3(
    sin(place * 131.0 + aSeed.y * 61.0 + uTime * 1.3),
    cos(place * 117.0 + aSeed.x * 53.0 + uTime),
    sin(place * 109.0 + aSeed.w * 47.0)
  );
  return p;
}

vec3 emberInView(float place) {
  return (modelViewMatrix * vec4(emberAt(place), 1.0)).xyz;
}

vec2 onScreen(vec3 view) {
  return view.xy / max(-view.z, 0.05);
}

void main() {
  float life = fract(aSeed.x * 3.7 + aSeed.w * 9.1 + uTime * (0.030 + 0.050 * aSeed.z)
    + uFilmTime * (0.55 + 0.5 * aSeed.z));
  float place = life * sqrt(life);
  float big = pow(aSeed.y, 14.0);

  float streak = 0.0012 + 0.0050 * aSeed.z * aSeed.z + 0.016 * step(0.93, aSeed.x) * aSeed.z;
  streak = (streak + uStretch) * (0.45 + place);
  float here = place - position.y * streak;
  vec3 view = emberInView(here);
  vec2 heading = onScreen(view) - onScreen(emberInView(here - 0.0016));
  heading /= max(length(heading), 1e-6);

  // never thinner than a pixel, and soft where the lens is out of focus
  float depth = max(-view.z, 0.05);
  float radius = 0.0012 + 0.0026 * aSeed.w * aSeed.w * aSeed.w + 0.0060 * big;
  float blur = 0.011 * abs(depth / 4.4 - 1.0) * (1.0 - smoothstep(0.6, 3.2, depth))
    + 0.0011 * max(depth - 6.0, 0.0);
  float drawnRadius = max(radius, uPixel * depth * 0.825) + blur;
  float glowRadius = drawnRadius * 3.4;
  view.xy += vec2(-heading.y, heading.x) * glowRadius * position.x
    + heading * glowRadius * position.z;

  float streakLength = length(emberInView(place).xy - emberInView(place - streak).xy);
  vAcross = position.x;
  vAlong = (position.y * streakLength - position.z * glowRadius) / glowRadius;
  vLength = streakLength / glowRadius;

  float twinkle = 0.60 + 0.40 * sin(uTime * (5.0 + aSeed.x * 13.0) + aSeed.y * 60.0)
    * sin(uTime * (2.3 + aSeed.z * 5.0) + aSeed.w * 40.0);
  float shown = smoothstep(uTail - 0.015, uTail + 0.07, place)
    * (1.0 - smoothstep(uHead - 0.05, uHead + 0.005, place))
    * smoothstep(0.0, 0.018, life) * (1.0 - smoothstep(0.90, 1.0, life));
  float heat = clamp(1.15 - place * 1.05 + 0.5 * (aSeed.y - 0.5) + big, 0.0, 1.0);
  vec3 color = mix(ORANGE, YELLOW, smoothstep(0.65, 1.0, heat));
  color = mix(DARK_RED, color, smoothstep(0.0, 0.6, heat));
  // the same light on a larger spot is dimmer
  float dilution = min(1.0, radius * radius / (drawnRadius * drawnRadius) * 1.6 + 0.02);
  vColor = color * twinkle * shown * uPresence * dilution * (1.0 + big)
    * smoothstep(0.12, 0.5, depth);

  gl_Position = shown > 0.001 ? projectionMatrix * vec4(view, 1.0) : OFF_SCREEN;
}
