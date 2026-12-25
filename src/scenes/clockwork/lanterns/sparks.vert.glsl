#include <off_screen>

/** the place on the rim of the dial where the spark ends */
attribute vec3 aGoal;
/** the moment its lantern catches */
attribute float aStart;
attribute vec3 aSeed;
uniform float uFilmTime, uTime, uCanvasHeight;
varying float vBrightness;

void main() {
  float flight = clamp(
    (uFilmTime - aStart - 0.022 * aSeed.x) / (0.050 + 0.020 * aSeed.y), 0.0, 1.0);
  float eased = flight * flight * (3.0 - 2.0 * flight);

  // up out of the lantern, then over to the dial
  vec3 bend = mix(position, aGoal, 0.45)
    + vec3((aSeed.y - 0.5) * 2.2, 1.3 + 1.2 * aSeed.z, 1.3 * (1.0 - aSeed.x));
  vec3 spark = mix(mix(position, bend, eased), mix(bend, aGoal, eased), eased);
  float midway = eased * (1.0 - eased) * 4.0;
  spark += midway * 0.16 * vec3(
    sin(eased * 13.0 + aSeed.x * 40.0),
    cos(eased * 11.0 + aSeed.y * 30.0),
    sin(eased * 9.0 + aSeed.z * 20.0)
  );
  spark += 0.012 * sin(uTime * vec3(2.1, 1.7, 1.9) + aSeed * 30.0);

  float twinkle = 0.85
    + 0.55 * sin(uTime * 7.0 + aSeed.z * 50.0) * sin(uTime * 4.3 + aSeed.x * 30.0);
  vBrightness = smoothstep(0.0, 0.05, flight) * (1.0 - smoothstep(0.86, 1.0, flight)) * twinkle;

  vec4 view = modelViewMatrix * vec4(spark, 1.0);
  float metres = 0.017 + 0.028 * aSeed.z * aSeed.z;
  float pixels = metres * uCanvasHeight * projectionMatrix[1][1] * 0.5 / max(-view.z, 0.3);
  gl_PointSize = clamp(pixels, 2.0, 22.0);
  gl_Position = vBrightness > 0.001 ? projectionMatrix * view : OFF_SCREEN;
}
