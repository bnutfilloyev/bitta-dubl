/** -1..1 */
varying vec2 vCorner;

void main() {
  vCorner = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
