#include <mayors_chair_points>
/** the moment of the scene at which it lights up */
attribute float aLitAt;
attribute float aSize;
attribute float aSeed;
uniform float uFilmTime;

const vec3 WARM = vec3(1.0, 0.62, 0.20);
const vec3 GREENISH = vec3(0.75, 1.0, 0.45);

void main() {
  float lit = smoothstep(aLitAt, aLitAt + 0.012, uFilmTime);
  // it flashes as it comes on
  float flash = lit * exp(-max(uFilmTime - aLitAt, 0.0) * 26.0);
  float twinkle = 0.55 + 0.18 * sin(uTime * (1.0 + aSeed * 3.0) + aSeed * 80.0);
  vColor = mix(WARM, GREENISH, step(0.86, aSeed)) * (lit * twinkle + flash * 2.6)
    * uLevel * aSize * 2.2;

  vec4 view = modelViewMatrix * vec4(position, 1.0);
  float size = 0.034 * min(aSize, 3.4) * (1.0 + flash * 1.6);
  gl_PointSize = clamp(pointSize(size, view), 1.0, 46.0);
  gl_Position = lit < 0.001 ? OFF_SCREEN : projectionMatrix * view;
}
