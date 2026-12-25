#include <floating_dust>

attribute float aSeed;
uniform vec3 uColor, uCenter, uSize, uDrift, uConeFrom, uConeTo;
uniform vec2 uConeRadius;
uniform float uTime, uIntensity, uPointSize, uAmbient, uCanvasHeight;
varying vec3 vColor;

float insideCone(vec3 p) {
  if (uConeRadius.y == 0.0) return 0.0;
  vec3 axis = uConeTo - uConeFrom;
  float along = clamp(dot(p - uConeFrom, axis) / dot(axis, axis), 0.0, 1.0);
  float off = length(p - uConeFrom - axis * along);
  return 1.0 - smoothstep(0.55, 1.0, off / mix(uConeRadius.x, uConeRadius.y, along));
}

void main() {
  vec3 sway = swayOfMote(aSeed, uTime);
  vec3 cell = fract(position + uDrift * uTime * (0.4 + aSeed) / uSize * 0.6 + sway * 0.012);
  vec3 mote = uCenter + (cell - 0.5) * uSize;

  // a mote that leaves the box on one side comes in on the other: fade it at the walls
  vec3 wall = smoothstep(0.0, 0.08, cell) * (1.0 - smoothstep(0.92, 1.0, cell));
  float twinkle = twinkleOfMote(aSeed, uTime);

  vec4 view = modelViewMatrix * vec4(mote, 1.0);
  float brightness = (uAmbient + insideCone(mote)) * wall.x * wall.y * wall.z * twinkle
    * (0.3 + aSeed * 0.9) * smoothstep(0.12, 0.7, -view.z);
  vColor = uColor * uIntensity * brightness;
  float size = uPointSize * (0.5 + aSeed * aSeed * 2.2) * uCanvasHeight / 900.0 * (3.4 / -view.z);
  gl_PointSize = min(size + 0.6, 34.0);
  gl_Position = projectionMatrix * view;
}
