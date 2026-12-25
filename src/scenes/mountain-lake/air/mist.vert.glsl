varying vec2 vOnVeil;
varying vec3 vPosition;

void main() {
  vOnVeil = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
