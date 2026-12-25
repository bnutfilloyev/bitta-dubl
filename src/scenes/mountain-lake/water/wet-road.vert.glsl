/** x along the road, metres from its middle, and its slope in the ground plane */
attribute vec3 aOnRoad;
varying vec3 vPosition, vOnRoad;

void main() {
  vPosition = position;
  vOnRoad = aOnRoad;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
