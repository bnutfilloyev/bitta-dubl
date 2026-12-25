/** front and back of the slice in x and y, its tile in zw */
attribute vec4 aSlice;
varying vec2 vScreen;
flat varying vec2 vDepths;

void main() {
  vScreen = position.xy;
  vDepths = aSlice.xy;
  vec2 inTile = position.xy * 0.5 + 0.5;
  gl_Position = vec4((aSlice.zw + inTile) / vec2(COLUMNS, ROWS) * 2.0 - 1.0, 0.0, 1.0);
}
