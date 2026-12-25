#include <clockwork_flake>

/** the hole in the dial and the foot of the steps to the gallery */
uniform vec3 uHole, uLanding;

void main() {
  float along = fract(position.x + uFilmTime * (4.03 + 3.41 * speedSeed()));
  vec3 way = uLanding - uHole;
  float spread = 0.10 + 1.15 * along;
  // the wind carries it in level, then it drops
  vec3 flake = uHole + vec3(
    way.x * along,
    way.y * pow(along, 1.45),
    way.z * along * (1.06 - 0.06 * along)
  );
  flake += vec3(
    (position.y - 0.5) * spread * 1.2 + 0.16 * sin(along * 9.0 + aSeed * 40.0) * along,
    (position.z - 0.5) * spread * 0.7,
    (sizeSeed() - 0.5) * spread * 1.3
  );
  drawFlake(flake, 1.3 * smoothstep(0.0, 0.05, along) * (1.0 - smoothstep(0.86, 1.0, along)));
}
