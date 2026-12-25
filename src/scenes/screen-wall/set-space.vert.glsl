uniform mat4 uWorldToSet;
/** place and direction in the space of the set */
varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosition = (uWorldToSet * world).xyz;
  vNormal = mat3(uWorldToSet) * mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}
