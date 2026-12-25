varying vec2 vOffset;

void main() {
  vOffset = uv - 0.5;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
