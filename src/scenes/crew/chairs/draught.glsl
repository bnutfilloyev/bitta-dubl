#include <crew_chairs>
uniform vec3 uChairFacing[CHAIRS];

/**
 * How the draught from the door pushes at the canvas backs, -1..1. A place on the cloth is -1..1
 * across, 0..1 up and the number of the chair.
 */
float draughtAt(vec3 cloth, float time) {
  float gust = 0.5 + 0.5 * sin(time * 0.31 + cloth.z * 1.9);
  float wave = sin(time * 1.15 + cloth.z * 2.1 + cloth.x * 1.7) * 0.6
    + sin(time * 2.1 + cloth.z * 5.0 + cloth.y * 3.0 + cloth.x * 2.6) * 0.4;
  return wave * (0.3 + 0.7 * gust);
}

/** where the posts hold the cloth */
const float POST = 0.86;
/** in metres */
const float MOST_SLACK = 0.0095;

/** The canvas hangs between two posts, so only its middle gives way. */
float slackAt(vec3 cloth) {
  float toPost = cloth.x / POST;
  return MOST_SLACK * max(0.0, 1.0 - toPost * toPost);
}

vec3 clothOffset(vec3 cloth, float time) {
  return uChairFacing[int(cloth.z + 0.5)] * slackAt(cloth) * draughtAt(cloth, time);
}
