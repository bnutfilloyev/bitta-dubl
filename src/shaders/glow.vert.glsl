uniform float uSize;
varying vec2 vOffset;

void main() {
  vOffset = uv - 0.5;
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  center.xy += position.xy * uSize;
  gl_Position = projectionMatrix * center;
}
