/** The dial has one round sheet of glass in the middle and twelve panes in a ring around it. */
const float RING_START = 1.80;
const float RING_END = 2.47;
const float PANE_ANGLE = 0.5235988;

struct Pane {
  /** metres from the middle of the dial */
  float radius;
  /** metres to the nearest glazing bar */
  float toEdge;
  float angle;
  float id;
};

Pane paneAt(vec2 point) {
  float radius = length(point);
  float angle = atan(point.y, point.x);
  if (radius < RING_START) return Pane(radius, RING_START - radius, angle, 0.0);
  float sector = angle / PANE_ANGLE + 0.5;
  float fromMiddle = abs(fract(sector) - 0.5);
  float toBar = (0.5 - fromMiddle) * PANE_ANGLE * radius;
  float toRing = min(radius - RING_START, RING_END - radius);
  return Pane(radius, min(toBar, toRing), angle, 5000.0 + floor(sector));
}

/** A random number that is the same all over a pane. */
float paneRandom(Pane pane, float divisor, float salt) {
  return hash13(vec3(mod(pane.id, divisor), floor(pane.id / divisor), salt));
}

float paneShade(Pane pane) {
  return paneRandom(pane, 97.0, 1.7);
}
