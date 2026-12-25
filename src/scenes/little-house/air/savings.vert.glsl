#include <common>
#include <off_screen>
#include <little_house_points>

/** when it leaves the box, as a place in the scene */
attribute float aStartsAt;
uniform vec3 uTinBox, uStackTop;
uniform float uFilmTime;

/** `position` is where the grain flies beside the thread, -1..1 in every direction. */
void main() {
  float age = (uFilmTime - aStartsAt) / (0.085 + 0.03 * aSeed);
  if (age < 0.0 || age > 1.0) {
    gl_Position = OFF_SCREEN;
    return;
  }
  vec3 slot = uTinBox + vec3(position.x * 0.012, 0.0, 0.0);
  vec3 board = uStackTop + vec3(position.x * 0.21, 0.0, position.z * 0.50);
  vec3 top = mix(uTinBox, board, 0.42) + vec3(0.10, 0.34, 0.30);
  float along = smoothstep(0.0, 1.0, age);
  vec3 grain = mix(mix(slot, top, along), mix(top, board, along), along);

  vec3 sway = vec3(
    sin(uTime * 0.5 + aSeed * 40.0 + age * 5.0),
    cos(uTime * 0.43 + aSeed * 70.0 + age * 4.0),
    sin(uTime * 0.37 + aSeed * 90.0)
  );
  // the thread is tight at both ends
  grain += sin(PI * age) * (position * 0.055 + sway * 0.028);

  float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + 3.0 * aSeed) + aSeed * 60.0);
  float fade = smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.86, 1.0, age));
  vColor = vec3(1.0, 0.66, 0.24) * twinkle * uAirLevel * fade;

  vec4 view = modelViewMatrix * vec4(grain, 1.0);
  gl_PointSize = min(pixelsAt(view, 3.2 + 4.4 * aSeed * aSeed) + 0.8, 22.0);
  gl_Position = projectionMatrix * view;
}
