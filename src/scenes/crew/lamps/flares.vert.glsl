#include <off_screen>
attribute vec3 aPlace;
attribute float aSize;
attribute vec3 aColor;
attribute float aSource;
uniform float uBrightness[SOURCES];
varying vec2 vOffset;
varying vec3 vColor;

void main() {
  vOffset = position.xy;
  vColor = aColor * uBrightness[int(aSource + 0.5)];
  vec4 view = modelViewMatrix * vec4(aPlace, 1.0);
  view.xy += position.xy * aSize;
  // in front of the lamp itself, which would cut the halo in two
  view.z += min(0.24, aSize * 0.4);
  gl_Position = vColor.r + vColor.g < 0.0005 ? OFF_SCREEN : projectionMatrix * view;
}
