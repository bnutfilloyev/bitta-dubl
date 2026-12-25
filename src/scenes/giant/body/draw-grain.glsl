#include <off_screen>
/** in pixels */
uniform float uCanvasHeight;
varying vec4 vColor;
varying float vDiameter, vSeed;
/** 1 = a streak along the way it flies, 0 = a crumb */
varying float vStreak;
varying vec2 vHeading;

float smallestDiameter() {
  return 1.25 * max(1.0, uCanvasHeight / 1000.0);
}

/** In pixels, for a radius in metres. */
float diameterOf(float radius, vec4 view) {
  return radius * projectionMatrix[1][1] * uCanvasHeight / max(-view.z, 0.05);
}

void drawGrain(Grain grain, vec4 view, float diameter, float streak, vec4 color) {
  vec2 heading = (modelViewMatrix * vec4(grain.heading, 0.0)).xy;
  vHeading = heading / max(length(heading), 1e-3);
  vDiameter = clamp(diameter, smallestDiameter(), 44.0);
  vSeed = grain.seed * 37.0 + uLayer;
  vStreak = streak;
  vColor = max(color, 0.0);
  gl_PointSize = vDiameter;
  bool isShown = grain.size >= 0.02 && -view.z >= 0.25;
  gl_Position = isShown ? projectionMatrix * view : OFF_SCREEN;
}
