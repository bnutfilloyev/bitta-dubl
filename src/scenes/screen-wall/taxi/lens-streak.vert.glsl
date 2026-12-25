/** metres */
const vec2 SIZE = vec2(4.6, 0.62);

varying vec2 vPlace;

void main() {
  vPlace = uv * 2.0 - 1.0;
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  center.xy += position.xy * SIZE;
  gl_Position = projectionMatrix * center;
}
