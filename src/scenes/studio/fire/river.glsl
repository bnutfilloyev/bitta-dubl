uniform vec3 uRiver[RIVER_POINTS];

/** Catmull-Rom curve through the river points. The first and the last one only give a direction. */
vec3 riverAt(float place) {
  const int PIECES = RIVER_POINTS - 3;
  float along = clamp(place, 0.0, 1.0) * float(PIECES);
  int i = min(int(along), PIECES - 1);
  float f = along - float(i);
  vec3 a = uRiver[i];
  vec3 b = uRiver[i + 1];
  vec3 c = uRiver[i + 2];
  vec3 d = uRiver[i + 3];
  return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f
    + (3.0 * b - a - 3.0 * c + d) * f * f * f);
}
