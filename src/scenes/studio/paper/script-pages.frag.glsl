#include <value_noise_2d>
#include <studio_room_light>
uniform sampler2D uPages;
uniform vec3 uEye;
uniform float uTime, uPresence, uBurnFront, uBurnLevel;
varying vec2 vUv;
varying vec2 vOnPage;
varying vec3 vPosition;
varying vec3 vNormal;
varying float vHanging, vHeat, vSeed;

/** The handwriting catches fire from the lower edge up. The pages near the fire go first. */
vec3 burnInk(vec3 color, vec3 paper) {
  float ink = (1.0 - smoothstep(0.27, 0.52, paper.g))
    * step(0.02, vOnPage.x) * step(vOnPage.x, 0.98);
  float ragged = valueNoise2d(vOnPage * vec2(7.0, 10.0) + vSeed * 9.0);
  float front = uBurnFront * (1.30 + 0.55 * vHeat) - (1.0 - vHeat) * 0.62
    - (1.0 - vOnPage.y) - 0.22 * ragged;
  float burning = smoothstep(0.0, 0.05, front);
  float edge = exp(-abs(front - 0.05) * 9.0);
  float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + 3.0 * ragged) + vOnPage.x * 31.0
    + vOnPage.y * 47.0);
  float level = uBurnLevel * uPresence;

  color = mix(color, vec3(0.0), ink * burning * 0.8 * uBurnLevel);
  vec3 ember = vec3(2.1, 0.38, 0.034) * burning * (0.35 + 0.65 * twinkle) * (0.35 + 0.65 * ragged);
  color += ink * level * (vec3(3.4, 1.05, 0.14) * edge + ember);
  return color + paper * vec3(0.42, 0.095, 0.012) * edge * level * 0.5;
}

void main() {
  vec3 normal = vNormal / max(length(vNormal), 1e-6);
  if (dot(normal, uEye - vPosition) < 0.0) normal = -normal;
  vec3 paper = texture2D(uPages, vUv).rgb;
  vec3 color = paper * roomLight(vPosition, normal, 0.55 * vHanging) * 2.1;
  color += paper * vec3(0.10, 0.15, 0.20) * uPower * max(normal.y, 0.0) * vHanging;
  if (uBurnLevel * vHeat > 0.002) color = burnInk(color, paper);
  gl_FragColor = vec4(color, 1.0);
}
