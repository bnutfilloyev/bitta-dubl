#include <mountain_lake_headlights>

uniform vec3 uEye;
uniform vec3 uMiddle, uSize, uDrift;
uniform float uFlakeSize, uAmbient, uPresence, uCanvasHeight;
uniform float uWindTime, uDaylight, uFullPower;
attribute float aSeed;
varying vec3 vColor;
/** 0 = a small sharp flake, 1 = a large one close to the lens */
varying float vNearness;

void main() {
  float time = uWindTime;
  vec3 cell = fract(position + uDrift * time * (0.45 + aSeed * 0.9) / uSize * 0.6);
  vec3 tumble = vec3(
    sin(time * 0.9 + aSeed * 40.0) * 0.10,
    sin(time * 1.3 + aSeed * 70.0) * 0.04,
    cos(time * 0.8 + aSeed * 31.0) * 0.10
  );
  vec3 flake = uMiddle + (cell - 0.5) * uSize + tumble;

  vec3 toHeadlights;
  vec3 headlights = headlightsAt(flake, toHeadlights);
  vec3 toEye = uEye - flake;
  float distanceToEye = length(toEye);
  toEye /= max(distanceToEye, 1e-3);
  // flakes shine when one looks towards the lamps
  float scatter = 0.5 + 2.4 * pow(max(dot(-toHeadlights, toEye), 0.0), 5.0);
  float glitter = 0.65 + 0.35 * sin(time * (2.0 + aSeed * 5.0) + aSeed * 80.0);
  // a flake that leaves the box on one side comes in on the other: fade it at the walls
  vec3 inBox = smoothstep(0.0, 0.07, cell) * (1.0 - smoothstep(0.93, 1.0, cell));
  float level = inBox.x * inBox.y * inBox.z * (0.35 + 0.9 * aSeed)
    * smoothstep(0.15, 0.9, distanceToEye);

  vec4 view = modelViewMatrix * vec4(flake, 1.0);
  float size = uFlakeSize * (0.5 + aSeed * aSeed * 2.0) * uCanvasHeight / 900.0
    * (3.4 / max(-view.z, 0.05)) + 0.7;
  vNearness = smoothstep(7.0, 18.0, size);
  vColor = (vec3(0.60, 0.72, 1.0) * uAmbient * uDaylight
    + min(headlights, vec3(6.0)) * scatter * 0.85 * glitter)
    * level * uPresence * uFullPower * mix(1.0, 0.20, vNearness);
  gl_PointSize = min(size, 30.0);
  gl_Position = projectionMatrix * view;
}
