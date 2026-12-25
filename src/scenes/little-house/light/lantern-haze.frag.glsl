#include <film_frame>
#include <value_noise>
#include <little_house_lantern>

/** the box that is filled with haze, in the axes of the house */
uniform vec3 uHazeMin, uHazeMax;
uniform vec3 uEye;
uniform float uIntensity, uTime;
varying vec3 vPosition;

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec2 haze = crossBox(pointInHouse(uEye), directionInHouse(ray), uHazeMin, uHazeMax);
  float start = max(haze.x, 0.05);
  float end = haze.y;
  vec2 bench = crossBox(uEye, ray, uBenchMin, uBenchMax);
  if (bench.y > max(bench.x, 0.0)) end = min(end, bench.x);
  if (end <= start) discard;

  float stride = (end - start) / float(STEPS);
  float jitter = hash13(vec3(gl_FragCoord.xy, filmFrame(uTime)));
  float light = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 point = uEye + ray * (start + (float(i) + 0.5 + (jitter - 0.5) * 0.8) * stride);
    // softer than on the floor, else the stars would break up into single steps
    float level = lanternAt(point, 5.0).level;
    if (level <= 0.003) continue;
    vec3 inHouse = pointInHouse(point);
    float clouds = valueNoise(point * 2.1 + vec3(uTime * 0.05, -uTime * 0.03, uTime * 0.04));
    float smoke = 0.35 + 1.4 * clouds * valueNoise(point * 4.3);
    light += level * smoke * exp(-inHouse.z * 0.75)
      * (1.0 - smoothstep(0.75, 1.7, abs(inHouse.x))) * (1.0 - smoothstep(0.24, 0.48, inHouse.y));
  }
  gl_FragColor = vec4(uLanternColor * uIntensity * min(light * stride, 3.0), 1.0);
}
