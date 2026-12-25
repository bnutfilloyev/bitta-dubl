/** how far the light goes into the set and down on every metre from the windows */
uniform vec2 uSunSlope;
/** the middle of the first window and the way to the next one, in metres into the set */
uniform float uFirstWindow, uWindowSpacing;

/** the glass in half a window, from the post in its middle to the frame, and from the sill up */
const vec2 PANE = vec2(0.03, 0.53);
const vec2 GLASS_HEIGHTS = vec2(1.0, 3.17);
/** heights of the two bars across a window, and half their thickness */
const vec2 BARS = vec2(1.62, 2.42);
const float HALF_BAR = 0.021;

/** 1 inside of a range, with soft edges. */
float within(vec2 range, float value, float blur) {
  return smoothstep(range.x - blur, range.x + blur, value)
    * (1.0 - smoothstep(range.y - blur, range.y + blur, value));
}

/** The height at which the light of a point has come through the wall. */
float heightAtWindow(vec3 point) {
  return point.y + uSunSlope.y * (point.x - WINDOW_WALL);
}

/** 0..1, how much sun gets through the windows to a point of the set. */
float sunAt(vec3 point) {
  float fromWall = point.x - WINDOW_WALL;
  if (fromWall < 0.05) return 0.0;
  float along = -point.z + uSunSlope.x * fromWall - uFirstWindow;
  float nearestWindow = clamp(floor(along / uWindowSpacing + 0.5), 0.0, 2.0);
  float fromMiddle = abs(along - nearestWindow * uWindowSpacing);
  float height = heightAtWindow(point);

  // the shadows get softer on their way
  float blur = 0.012 + fromWall * 0.006;
  float glass = within(PANE, fromMiddle, blur) * within(GLASS_HEIGHTS, height, blur);
  vec2 besideBars = smoothstep(HALF_BAR - blur, HALF_BAR + blur, abs(height - BARS));
  return glass * besideBars.x * besideBars.y;
}
