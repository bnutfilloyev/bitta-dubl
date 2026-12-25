#include <mayors_chair_points>
uniform vec3 uContact;

const float TURN = 6.283;
const float GROUND = 0.08;

float randomAt(float n, float scale) {
  return fract(sin(n) * scale);
}

/** The sparks leave the contact in four groups, one after the other, and every burst is another. */
void main() {
  vec3 seed = position;
  float clock = uTime * 0.8 + floor(seed.x * 4.0) * 0.25;
  float life = fract(clock);
  float burst = floor(clock);

  float angle = randomAt(burst * 7.13 + seed.y * 91.7, 4375.5) * TURN;
  float force = randomAt(burst * 3.7 + seed.z * 57.3, 9371.1);
  float outwards = (0.5 + 1.5 * force) * 0.7;
  float seconds = life * 1.3;
  vec3 spark = uContact + vec3(
    cos(angle) * outwards * seconds,
    (0.6 + force) * seconds - 3.6 * seconds * seconds,
    sin(angle) * outwards * seconds
  );
  spark.y = max(spark.y, GROUND);

  vec3 color = mix(vec3(2.4, 1.7, 0.7), vec3(1.6, 0.5, 0.1), life);
  vColor = color * uLevel * 1.8 * exp(-life * 2.6);
  vec4 view = modelViewMatrix * vec4(spark, 1.0);
  gl_PointSize = clamp(pointSize(0.024 * (1.0 - life * 0.6), view), 1.5, 12.0);
  gl_Position = projectionMatrix * view;
}
