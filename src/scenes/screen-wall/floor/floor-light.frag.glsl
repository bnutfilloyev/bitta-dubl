#include <value_noise>
#include <screen_wall_baked_light>
#include <screen_wall_car_axes>

uniform vec2 uWallCenter;
uniform vec3 uWall, uWallLight[2];
uniform float uPower, uHeadlights, uStreetLight, uTravel;
varying vec3 vPosition;
varying vec2 vUv;

/** metres from the middle of the car */
const float BUMPER = 2.25;
const float HEADLIGHT = 0.55;
const float LANE = 1.75;

/** The screens light up the strip of floor in front of them. */
vec3 lightOfWall(float wetness) {
  vec3 color = mix(uWallLight[0], uWallLight[1], smoothstep(-3.5, 3.5, vPosition.x));
  float toWall = max(uWall.x - length(vPosition.xz - uWallCenter), 0.0);
  return color * (0.055 * exp(-toWall * 0.55) + 0.004) * (0.6 + 0.8 * wetness);
}

/** Two pools of light that grow wider in front of the car. */
vec3 lightOfHeadlights(vec2 fromCar, float wetness) {
  float ahead = fromCar.y - BUMPER;
  if (ahead <= 0.0) return vec3(0.0);
  float across = (abs(fromCar.x) - HEADLIGHT) / (0.34 + ahead * 0.30);
  float falloff = smoothstep(0.0, 0.7, ahead) / (1.0 + ahead * ahead * 0.35);
  return vec3(1.0, 0.86, 0.62) * uHeadlights * exp(-across * across) * falloff
    * (0.05 + 0.16 * wetness);
}

/** The light trails on both sides of the car, and the street lamps that pass over it. */
vec3 lightOfStreet(vec2 fromCar, float wetness) {
  vec3 color = fromCar.x * uCarNose.y > 0.0 ? vec3(1.0, 0.52, 0.12) : vec3(1.0, 0.05, 0.03);
  float across = (abs(fromCar.x) - LANE) / 0.62;
  float wave = 0.5 + 0.5 * sin(fromCar.y * 1.1 + uTravel * 2.2);
  float ripple = valueNoise(vec3(fromCar.x * 9.0, 4.0, fromCar.y * 0.35 + uTravel * 0.8));
  float trails = exp(-across * across) * (0.35 + 0.65 * wave * wave)
    * (0.018 + 0.10 * wetness) * (0.35 + 1.3 * ripple * ripple);
  float lamp = pow(0.5 + 0.5 * sin(fromCar.y * 1.5 + uTravel * 1.32), 6.0);
  return color * (trails + vec3(1.0, 0.8, 0.6) * 0.010 * lamp) * uStreetLight;
}

void main() {
  float wetness = valueNoise(vec3(vPosition.x * 31.0, 0.0, vPosition.z * 31.0))
    * valueNoise(vec3(vPosition.x * 3.0, 0.0, vPosition.z * 3.0));
  vec2 fromCar = inCarAxes(vPosition.xz - uCarPosition);
  vec3 light = bakedLight(vUv) * 0.5 + lightOfWall(wetness) + lightOfHeadlights(fromCar, wetness);
  if (uStreetLight > 0.004) light += lightOfStreet(fromCar, wetness);
  gl_FragColor = vec4(light * uPower, 1.0);
}
