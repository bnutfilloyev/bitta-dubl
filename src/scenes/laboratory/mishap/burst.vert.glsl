/** in metres from the heart */
varying vec2 vPlace;

/** Always faces the camera. */
void main() {
  vPlace = position.xy;
  vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  view.xy += position.xy;
  gl_Position = projectionMatrix * view;
}
