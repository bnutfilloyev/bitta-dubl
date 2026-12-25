#include <off_screen>
#include <studio_river>
/** place on the river in x, random numbers in yzw */
attribute vec4 aSeed;
uniform float uTime, uFilmTime, uTail, uHead;
varying vec2 vUv;
varying vec2 vNoiseOffset;
varying float vDensity;

void main() {
  float place = fract(aSeed.x + uTime * 0.010 + uFilmTime * 0.25);
  float shown = smoothstep(uTail - 0.05, uTail + 0.12, place)
    * (1.0 - smoothstep(uHead - 0.12, uHead + 0.02, place))
    * smoothstep(0.0, 0.08, place) * (1.0 - smoothstep(0.85, 1.0, place));
  vUv = uv;
  vNoiseOffset = aSeed.yz;
  vDensity = shown * (1.0 - 0.55 * place);

  vec3 center = riverAt(place)
    + vec3(0.0, 0.10 + 0.25 * (aSeed.w - 0.5), (aSeed.z - 0.5) * 0.8);
  vec4 view = modelViewMatrix * vec4(center, 1.0);
  float angle = aSeed.y * 6.28;
  mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  view.xy += turn * position.xy * (1.1 + 1.7 * place + 0.5 * aSeed.w);
  gl_Position = shown > 0.002 ? projectionMatrix * view : OFF_SCREEN;
}
