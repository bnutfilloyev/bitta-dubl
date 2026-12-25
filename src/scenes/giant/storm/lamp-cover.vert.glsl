/** -1..1 */
varying vec2 vCorner;

const vec2 SIZE = vec2(4.6, 4.4);

void main() {
  vCorner = position.xy * 2.0;
  vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  view.xy += position.xy * SIZE;
  gl_Position = projectionMatrix * view;
}
