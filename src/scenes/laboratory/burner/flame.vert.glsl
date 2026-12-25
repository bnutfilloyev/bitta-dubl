/** in metres from the burner */
varying vec2 vPlace;

/** Turns to the camera around its vertical axis only. */
void main() {
  vPlace = position.xy;
  vec4 view = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
  view.x += position.x;
  gl_Position = projectionMatrix * view;
}
