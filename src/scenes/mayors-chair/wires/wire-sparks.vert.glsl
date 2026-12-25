#include <mayors_chair_points>
/** from the pole, along the wire */
attribute float aMetres;
/** number of the wire */
attribute float aWire;
attribute float aSeed;
uniform vec3 uImpact;
uniform float uWaveRadius;

float randomAt(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

void main() {
  float reached = smoothstep(0.0, 0.4, uWaveRadius - length(position - uImpact));

  float speed = 0.55 + 0.25 * randomAt(aWire);
  float pulse = exp(-fract(aMetres * 0.21 - uTime * speed + randomAt(aWire + 3.0)) * 26.0);
  float crackle = step(0.982, randomAt(floor(uTime * 14.0) + aSeed * 91.0 + aWire));
  // some of the points are small bulbs on the wire
  float isBulb = step(0.86, aSeed);
  float glow = 0.35 + 0.25 * sin(uTime * 3.0 + aSeed * 200.0);
  vec3 bulbColor = mix(vec3(1.0, 0.66, 0.2), vec3(0.2, 1.0, 0.4), step(0.93, aSeed));
  vColor = vec3(0.55, 1.7, 0.65) * pulse * 2.6
    + vec3(1.8, 1.5, 0.8) * crackle * 2.4
    + bulbColor * isBulb * glow * 1.8;
  vColor *= reached * uLevel * 1.5;

  vec4 view = modelViewMatrix * vec4(position, 1.0);
  // in front of the wire, which would cut the point in half
  view.z += 0.05;
  float size = 0.030 + 0.055 * crackle + 0.040 * pulse + 0.040 * isBulb;
  gl_PointSize = clamp(pointSize(size, view), 1.0, 16.0);
  gl_Position = reached < 0.01 ? OFF_SCREEN : projectionMatrix * view;
}
