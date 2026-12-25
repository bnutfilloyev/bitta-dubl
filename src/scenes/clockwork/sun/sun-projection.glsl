#include <clockwork_measures>

uniform vec3 uSunPosition;

/** Follows the ray from the sun through a point to the dial. The mask reaches from -1 to 1. */
vec2 projectOnMask(vec3 point) {
  float scale = (DIAL_CENTER.z - uSunPosition.z) / max(point.z - uSunPosition.z, 0.05);
  vec2 onDial = uSunPosition.xy + (point.xy - uSunPosition.xy) * scale;
  return (onDial - DIAL_CENTER.xy) / (MASK_SIZE * 0.5);
}
