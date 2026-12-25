#include <off_screen>
#include <little_house_points>
#include <little_house_sunlight>

attribute vec3 aDirection;
/** when its board comes to its seat, as a place in the scene */
attribute float aStartsAt;
/** 1 = a soft cloud that rises, 0 = a grain that falls */
attribute float aIsCloud;
uniform float uFilmTime;

void main() {
  float age = (uFilmTime - aStartsAt) / (0.035 + 0.05 * aSeed);
  if (age < 0.0 || age > 1.0) {
    gl_Position = OFF_SCREEN;
    return;
  }
  bool isCloud = aIsCloud > 0.5;
  float spread = 1.0 - (1.0 - age) * (1.0 - age);
  vec3 sway = vec3(
    sin(uTime * 0.6 + aSeed * 50.0),
    sin(uTime * 0.45 + aSeed * 90.0),
    cos(uTime * 0.5 + aSeed * 70.0)
  );
  vec3 point = position + aDirection * (isCloud ? 0.075 : 0.17) * spread + sway * 0.012 * age;
  point.y += isCloud ? 0.05 * age : -0.10 * age * age;

  vec3 light = uSunColor * 0.075 * sunAt(point) + vec3(0.10, 0.125, 0.155) * 0.55;
  float fade = (1.0 - age) * (1.0 - age) * smoothstep(0.0, 0.08, age);
  vColor = light * (isCloud ? 0.12 : 1.1) * uAirLevel * fade;

  vec4 view = modelViewMatrix * vec4(point, 1.0);
  float size = isCloud ? 46.0 * (0.5 + 0.9 * spread) * (0.6 + 0.6 * aSeed) : 3.2 * (0.5 + aSeed);
  gl_PointSize = min(pixelsAt(view, size), 120.0);
  gl_Position = projectionMatrix * view;
}
