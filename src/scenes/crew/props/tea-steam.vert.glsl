attribute vec3 aGlass;
varying vec2 vUv;
varying float vGlass;

/** Turns to the camera around its vertical axis only. */
void main() {
  vUv = uv;
  vGlass = float(gl_InstanceID);
  vec4 view = modelViewMatrix * vec4(aGlass + vec3(0.0, position.y, 0.0), 1.0);
  view.x += position.x;
  gl_Position = projectionMatrix * view;
}
