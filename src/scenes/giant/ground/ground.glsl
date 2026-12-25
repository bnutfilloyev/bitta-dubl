/** heights of the sand, one texel for each point of the grid */
uniform sampler2D uGround;
/** the grid in Blender axes: x to the right, y into the set */
uniform vec2 uGroundCorner, uGroundSize;

/** Height of the sand at a place, given as x and z of the set. Beyond the edge it goes on level. */
float groundAt(vec2 place) {
  vec2 share = clamp((vec2(place.x, -place.y) - uGroundCorner) / uGroundSize, 0.0, 1.0);
  vec2 points = vec2(textureSize(uGround, 0));
  return texture2D(uGround, (share * (points - 1.0) + 0.5) / points).r;
}
