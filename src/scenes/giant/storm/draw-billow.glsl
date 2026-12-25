#include <off_screen>
/** four random numbers, 0..1, the first one spreads the billows evenly */
attribute vec4 aSeed;
uniform float uTime;
uniform float uLevel;
/** the sprite turned round its middle, -0.5..0.5 */
varying vec2 vCorner;
varying float vTurn;
varying vec2 vSeed;
/** in metres above the floor */
varying float vHeight;
varying float vAlpha;

void drawBillow(vec3 center, float size, float alpha) {
  vec4 view = modelViewMatrix * vec4(center, 1.0);
  // right in front of the lens it would fill the picture
  vAlpha = alpha * smoothstep(0.9, 2.6, -view.z);
  vTurn = aSeed.y * 6.28 + uTime * 0.05 * (aSeed.z - 0.5);
  vCorner = mat2(cos(vTurn), sin(vTurn), -sin(vTurn), cos(vTurn)) * position.xy;
  vSeed = aSeed.xy;
  vHeight = center.y + position.y * size;
  view.xy += position.xy * size;
  gl_Position = vAlpha < 0.004 ? OFF_SCREEN : projectionMatrix * view;
}
