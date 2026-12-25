uniform vec3 uColor;
uniform sampler2D uSlices;
varying vec4 vScreen;
flat varying vec2 vTile;

void main() {
  // stays off the edge, where the next tile would shine through
  vec2 inTile = clamp(vScreen.xy / vScreen.w * 0.5 + 0.5, 0.004, 0.996);
  gl_FragColor = vec4(uColor * texture2D(uSlices, (vTile + inTile) / vec2(COLUMNS, ROWS)).r, 1.0);
}
