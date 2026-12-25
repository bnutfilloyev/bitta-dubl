#include <clockwork_sunlight>
#include <clockwork_flake>

/** how bright a flake gets inside a shaft of sunlight */
uniform float uShaftLight;

void main() {
  float fallen = uFilmTime * (2.325 + 2.015 * speedSeed());
  vec3 cell = fract(position + vec3(
    0.10 * sin(fallen * 3.1 + aSeed * 50.0) + 0.0775 * uFilmTime,
    -fallen,
    0.06 * cos(fallen * 2.7 + aSeed * 31.0)
  ));
  vec3 flake = vec3((cell.x - 0.5) * 13.0, cell.y * 7.6 + 0.05, -1.0 - cell.z * 8.2);

  float sun = sunAt(flake, 1.5);
  // a flake that leaves the room on one side comes in on the other: fade it at the walls
  float light = (0.20 + uShaftLight * 2.6 * sun * sun)
    * smoothstep(0.0, 0.05, cell.y) * (1.0 - smoothstep(0.93, 1.0, cell.y))
    * smoothstep(0.0, 0.04, cell.x) * (1.0 - smoothstep(0.96, 1.0, cell.x))
    * smoothstep(0.0, 0.03, cell.z) * (1.0 - smoothstep(0.96, 1.0, cell.z));
  drawFlake(flake, light);
}
