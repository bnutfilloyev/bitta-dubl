varying vec3 vPosition;
varying float vDistance;

void main() {
  vPosition = position;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  vDistance = -view.z;
  gl_Position = projectionMatrix * view;
}
