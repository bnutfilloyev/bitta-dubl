varying float vAlong;
varying vec3 vNormalView;

void main() {
  vAlong = uv.x;
  vNormalView = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
