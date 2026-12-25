#include <floating_dust>
#include <little_house_points>
#include <little_house_lantern>

void main() {
  vec3 sway = swayOfMote(aSeed, uTime);
  vec3 drift = vec3(-0.005, -0.0035, 0.006) * uTime * (0.4 + aSeed);
  vec3 cell = fract(position + drift + sway * 0.010);
  vec3 mote = vec3(-3.5, 0.06, -9.0) + cell * vec3(7.4, 2.6, 5.6);

  vec3 light = uSunColor * 0.11 * sunAt(mote) + vec3(0.010, 0.016, 0.024);
  if (uLanternColor.r > 0.004) light += uLanternColor * 0.16 * lanternAt(mote, 1.6).level;

  vec4 view = modelViewMatrix * vec4(mote, 1.0);
  float twinkle = twinkleOfMote(aSeed, uTime);
  vColor = light * uAirLevel * twinkle * (0.3 + aSeed) * smoothstep(0.3, 1.2, -view.z);
  gl_PointSize = min(pixelsAt(view, 2.1 * (0.5 + aSeed * aSeed * 2.0)) + 0.6, 20.0);
  gl_Position = projectionMatrix * view;
}
