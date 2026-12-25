attribute vec3 aPrevious, aNext;
/** -1 and 1 on the two edges of the line */
attribute float aSide;

/** The direction across a line as the camera sees it. All in view space. */
vec3 acrossLine(vec3 point, vec3 previous, vec3 next) {
  vec3 across = cross(next - previous, -point);
  return across / max(length(across), 1e-4);
}
