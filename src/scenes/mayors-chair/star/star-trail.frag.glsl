#include <value_noise>
uniform float uStarPlace, uLevel, uTime;
varying vec2 vPlace;

void main() {
  float behind = uStarPlace - vPlace.x;
  if (behind < 0.0) discard;
  float middle = 1.0 - abs(vPlace.y);
  float streaks = 0.55
    + 0.9 * valueNoise(vec3(vPlace.x * 60.0 - uTime * 3.0, vPlace.y * 2.0, uTime * 2.0));
  float core = pow(clamp(middle, 0.0, 1.0), 6.0) * exp(-behind * 8.0);
  vec3 color = vec3(0.10, 1.0, 0.36) * middle * middle * streaks * 1.3
    + vec3(0.8, 1.4, 0.9) * core * 2.2;
  float fade = exp(-behind * 4.2) * smoothstep(0.0, 0.012, behind);
  gl_FragColor = vec4(color * fade * uLevel, 1.0);
}
