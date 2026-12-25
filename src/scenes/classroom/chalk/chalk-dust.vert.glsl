#include <classroom_sunlight>

/** film time at which the grain falls off its drawing */
attribute float aLoosenedAt;
attribute vec3 aVelocity;
attribute float aScale, aIsYellow, aSeed;

uniform float uFilmTime, uTime, uIntensity, uCanvasHeight;
varying vec3 vColor;

const vec3 WHITE = vec3(1.0, 0.93, 0.82);
const vec3 YELLOW = vec3(1.0, 0.66, 0.14);

void main() {
  float age = (uFilmTime - aLoosenedAt) / (0.045 + 0.075 * aSeed);
  float isFalling = step(0.0, age) * step(age, 1.0);
  age = clamp(age, 0.0, 1.0);

  vec3 sway = vec3(
    sin(uTime * 0.7 + aSeed * 50.0),
    sin(uTime * 0.5 + aSeed * 90.0),
    cos(uTime * 0.6 + aSeed * 70.0)
  );
  vec3 grain = position + aVelocity * aScale * 0.30 * sqrt(age) + sway * 0.035 * age;
  grain.y -= 0.42 * age * age * (0.4 + aSeed);

  vec4 view = modelViewMatrix * vec4(grain, 1.0);
  float brightness = isFalling * (1.0 - age) * smoothstep(0.0, 0.05, age)
    * (0.35 + 0.65 * aSeed) * (0.7 + 1.6 * sunAt(grain)) * smoothstep(0.2, 0.8, -view.z);
  vColor = mix(WHITE, YELLOW, aIsYellow) * uIntensity * brightness;
  float size = 3.0 * (0.5 + aSeed * aSeed * 1.6) * (0.45 + 0.55 * aScale)
    * uCanvasHeight / 900.0 * (3.4 / max(-view.z, 0.1));
  gl_PointSize = min(isFalling * (size + 0.7), 30.0);
  gl_Position = projectionMatrix * view;
}
