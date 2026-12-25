uniform float uLength;
varying float vAlong;
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying vec3 vAxis;

void main() {
  vAlong = position.y / uLength;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vAxis = normalize(mat3(modelMatrix) * vec3(0, 1, 0));
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPositionWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
