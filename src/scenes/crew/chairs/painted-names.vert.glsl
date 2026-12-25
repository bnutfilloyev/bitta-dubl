#include <crew_draught>
/** -1..1 across, 0..1 up, number of the chair */
attribute vec3 aCloth;
uniform float uTime;
uniform float uPrinted[CHAIRS];
uniform vec3 uPaint[CHAIRS];
varying vec2 vOnSheet;
varying vec3 vCloth;
varying vec3 vPaint;
varying float vPrinted;

/** The sheet has three rows of three names. */
vec2 placeOnSheet() {
  float row = floor((aCloth.z + 0.5) / 3.0);
  float column = aCloth.z - row * 3.0;
  // the edge of a name must not run into the next one
  vec2 inCell = clamp(vec2(aCloth.x * 0.5 + 0.5, 1.0 - aCloth.y), 0.01, 0.99);
  return vec2((column + inCell.x) / 3.0, 1.0 - (row + inCell.y) / 3.0);
}

void main() {
  int chair = int(aCloth.z + 0.5);
  vOnSheet = placeOnSheet();
  vCloth = aCloth;
  vPaint = uPaint[chair];
  vPrinted = uPrinted[chair];
  vec3 moved = position + clothOffset(aCloth, uTime);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(moved, 1.0);
}
