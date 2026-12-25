#include <value_noise>
#include <clockwork_panes>

uniform float uRadius;
varying vec2 vUv;

/** Ridges of noise on top of each other, bent like the ferns that frost grows on glass. */
float frostFern(vec2 point) {
  const mat2 TURN = mat2(0.80, 0.60, -0.60, 0.80);
  float sum = 0.0;
  float amplitude = 0.55;
  for (int i = 0; i < 4; i++) {
    vec2 bend = vec2(valueNoise(vec3(point * 0.7, 3.0)), valueNoise(vec3(point * 0.7, 9.0)));
    float noise = valueNoise(vec3(point + 2.2 * bend, float(i) * 3.7));
    sum += amplitude * (1.0 - abs(2.0 * noise - 1.0));
    point = TURN * point * 2.15;
    amplitude *= 0.5;
  }
  return sum;
}

/** Red: ferns. Green: cloudy breath. Blue: the outline of the snow that lies on the sill. */
void main() {
  vec2 point = (vUv * 2.0 - 1.0) * uRadius;
  Pane pane = paneAt(point);
  float fern = frostFern(point * 2.6 + paneShade(pane) * 17.0);
  float breath = fbm(vec3(point * 1.3, paneRandom(pane, 89.0, 5.1) * 9.0));
  float snowLine = fbm(vec3(point.x * 1.4, 2.0, 0.0));
  gl_FragColor = vec4(fern, breath, snowLine, 1.0);
}
