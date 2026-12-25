uniform mat4 uWorldToSet;
varying vec3 vPosition;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosition = (uWorldToSet * world).xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
