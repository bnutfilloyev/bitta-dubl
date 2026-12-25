// hands over position and normal in the space of the set, where the ray marches work
uniform mat4 uWorldToSet;
varying vec3 vPosition;
varying vec3 vNormal;

void main() {
  mat4 toSet = uWorldToSet * modelMatrix;
  vPosition = (toSet * vec4(position, 1.0)).xyz;
  vNormal = normalize(mat3(toSet) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
