uniform mat4 uWorldToSet;
varying vec3 vPosition, vNormal;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosition = (uWorldToSet * world).xyz;
  vNormal = mat3(uWorldToSet) * mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}
