#include <mountain_lake_measures>

/** Metres from the middle of the road, at a point of the ground (x and z). */
float acrossRoad(vec2 ground) {
  float bend = max(0.0, ground.x - ROAD_BENDS_FROM);
  float slope = 2.0 * ROAD_BEND * bend;
  return (-ground.y - ROAD_DISTANCE - ROAD_BEND * bend * bend) / sqrt(1.0 + slope * slope);
}

/** The two ruts of the wheels, where most of the water stands. */
float rutAt(float across) {
  float offset = (abs(across) - 0.72) / 0.30;
  return exp(-offset * offset);
}

/** Hollows of the asphalt, 0..1. Needs value_noise. */
float hollowAt(vec2 ground) {
  return valueNoise(vec3(ground * 0.9, 3.0)) * 0.62 + valueNoise(vec3(ground * 2.7, 8.0)) * 0.38;
}
