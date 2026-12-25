#include <off_screen>
uniform float uTime, uLevel, uCanvasHeight, uPointScale;
varying vec3 vColor;

/** In canvas pixels. `size` is the share of the canvas height at a distance of one metre. */
float pointSize(float size, vec4 view) {
  return size * uPointScale * uCanvasHeight / -view.z;
}
