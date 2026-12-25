/** Where a mote sways to, -1..1 in every direction. `seed` is its random number, 0..1. */
vec3 swayOfMote(float seed, float time) {
  return vec3(
    sin(time * 0.21 + seed * 40.0),
    cos(time * 0.17 + seed * 31.0),
    sin(time * 0.13 + seed * 23.0)
  );
}

/** A mote glints as it turns: 0.1..1. */
float twinkleOfMote(float seed, float time) {
  return 0.55 + 0.45 * sin(time * (1.0 + seed * 2.0) + seed * 80.0);
}
