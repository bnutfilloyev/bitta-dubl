varying vec2 vUv;

/** Turns to the camera around its vertical axis only. */
void main() {
  vUv = uv;
  vec4 view = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
  view.x += position.x;
  gl_Position = projectionMatrix * view;
}
