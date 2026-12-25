varying vec2 vPoint;
varying vec2 vUv;

void main() {
  vPoint = position.xy;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
