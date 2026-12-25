/** the direction of the path */
attribute vec3 aDirection;
/** x: 0..1 along the path, y: -1 and 1 at the two sides of the ribbon */
attribute vec2 aPlace;
uniform float uStarPlace;
varying vec2 vPlace;

void main() {
  vPlace = aPlace;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec3 side = cross(mat3(modelMatrix) * aDirection, cameraPosition - world.xyz);
  side /= max(length(side), 1e-4);
  float behind = max(uStarPlace - aPlace.x, 0.0);
  world.xyz += side * aPlace.y * (0.035 + 0.16 * exp(-behind * 9.0));
  gl_Position = projectionMatrix * viewMatrix * world;
}
