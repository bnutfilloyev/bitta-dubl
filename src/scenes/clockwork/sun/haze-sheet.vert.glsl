/** front and back of the slice in x and y, its tile in zw */
attribute vec4 aSlice;
varying vec4 vScreen;
flat varying vec2 vTile;

void main() {
  vTile = aSlice.zw;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, aSlice.x, 1.0);
  vScreen = gl_Position;
}
