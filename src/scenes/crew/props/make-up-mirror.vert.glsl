/** both in the space of the mirror: x right, y up, z out of the glass */
varying vec3 vPoint;
varying vec3 vEye;

void main() {
  vPoint = position;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
