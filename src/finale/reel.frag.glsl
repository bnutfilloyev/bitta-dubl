#include <value_noise>
const float FIFTH_OF_TURN = 6.2831853 / 5.0;
/** radii in metres */
const float RIM = DISC_RADIUS - 0.2;
const float HUB = 3.2;
const float GROOVE = 29.4;
const float WINDOW = 8.1;
const float WINDOW_TO_CENTER = 18.2;

uniform float uLevel, uTurn;
uniform vec3 uColor;
varying vec3 vPosition;

/** The metal of the reel: a disc with five round windows and a groove near the rim. */
float metal(vec2 p) {
  float radius = length(p);
  float disc = smoothstep(HUB, HUB + 0.7, radius) * (1.0 - smoothstep(RIM - 0.7, RIM, radius));
  float angle = atan(p.y, p.x);
  angle = mod(angle + FIFTH_OF_TURN * 0.5, FIFTH_OF_TURN) - FIFTH_OF_TURN * 0.5;
  vec2 folded = vec2(cos(angle), sin(angle)) * radius;
  float fromWindow = length(folded - vec2(WINDOW_TO_CENTER, 0.0));
  float window = smoothstep(WINDOW - 0.35, WINDOW + 0.35, fromWindow);
  float groove = 0.25 + 0.75 * smoothstep(0.0, 0.55, abs(radius - GROOVE));
  return disc * window * groove;
}

void main() {
  float c = cos(uTurn);
  float s = sin(uTurn);
  float radius = length(vPosition.xz);
  float angle = atan(vPosition.z, vPosition.x);

  // brushed metal: the highlights and the dirt stay in place, only the windows turn
  float shine = 1.0 - 0.5 * smoothstep(4.0, 33.0, radius);
  shine *= 0.62 + 0.75 * pow(abs(cos(angle + 0.6)), 6.0)
    + 0.35 * pow(abs(cos(angle * 2.0 - 0.4)), 10.0) + 0.05 * sin(radius * 9.0);
  float dirt = 0.55 + 0.65 * fbm(vec3(vPosition.xz * 0.35, 1.0));
  float alpha = metal(mat2(c, -s, s, c) * vPosition.xz) * dirt * shine;
  gl_FragColor = vec4(uColor * alpha * uLevel, 1.0);
}
