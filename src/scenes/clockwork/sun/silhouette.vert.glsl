#include <clockwork_sun_projection>

/** pivot in set space */
attribute vec3 aPivot;
attribute float aKind;
/** half size in xy, middle as seen from the pivot in zw */
attribute vec4 aBox;
attribute vec4 aShape;
/** angle at rest, turns per turn of the minute hand */
attribute vec2 aRotation;
uniform float uTurn, uSwing;
varying vec2 vPoint;
flat varying vec4 vShape;
flat varying int vKind;

void main() {
  vKind = int(aKind);
  vShape = aShape;
  // a little larger than the outline, with room for its soft edge. The deck has none
  float margin = vKind == DECK ? 1.0 : 1.04;
  vPoint = position.xy * aBox.xy * margin + aBox.zw;

  float angle = aRotation.x + aRotation.y * uTurn + (vKind == PENDULUM ? uSwing : 0.0);
  mat2 rotation = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  // the deck lies flat, all the rest stands upright
  vec3 corner = aPivot
    + (vKind == DECK ? vec3(vPoint.x, 0.0, vPoint.y) : vec3(rotation * vPoint, 0.0));

  // with the distance from the sun in w the outlines keep their perspective
  float fromSun = corner.z - uSunPosition.z;
  gl_Position = vec4(projectOnMask(corner) * fromSun, 0.0, fromSun);
}
