#include <value_noise>
#include <classroom_sunlight>

uniform float uIntensity, uTime, uDarkness;
uniform vec3 uToSun, uEye;
varying vec3 vPoint;
varying float vShare;

const vec3 SUNNY = vec3(1.0, 0.70, 0.36);
const vec3 DARK = vec3(0.26, 0.66, 0.64);

/** valueNoise on a plane, for half the work: the sheets fill the screen many times over. */
float flatNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash13(vec3(cell, 1.0)), hash13(vec3(cell + vec2(1, 0), 1.0)), f.x),
    mix(hash13(vec3(cell + vec2(0, 1), 1.0)), hash13(vec3(cell + 1.0, 1.0)), f.x),
    f.y
  );
}

float smoke() {
  vec2 place = vPoint.xy + vPoint.z * vec2(0.7, -0.45);
  return flatNoise(place * 1.15 + vec2(0.06, -0.05) * uTime) * 0.65
    + flatNoise(place * vec2(2.6, 3.4) - vec2(0.05, 0.02) * uTime) * 0.35;
}

void main() {
  float sun = sunAt(vPoint);
  if (sun < 0.004) discard;
  // the shadows of the bars are wider in the air than on the floor
  float fromWall = vPoint.x - WINDOW_WALL;
  vec2 besideBars = smoothstep(
    0.02,
    0.10 + 0.012 * fromWall,
    abs(heightAtWindow(vPoint) - BARS)
  );
  sun *= besideBars.x * besideBars.y;

  vec3 fromEye = vPoint - uEye;
  float eyeDistance = length(fromEye);
  float againstSun = max(dot(fromEye / max(eyeDistance, 1e-3), uToSun), 0.0);
  float density = smoke();
  float light = sun * (0.12 + 2.1 * density * density) * exp(-(vPoint.x + 5.0) * 0.085)
    * (0.55 + 1.5 * againstSun * againstSun) * smoothstep(0.15, 1.5, eyeDistance);
  gl_FragColor = vec4(mix(SUNNY, DARK, uDarkness) * uIntensity * vShare * light, 1.0);
}
