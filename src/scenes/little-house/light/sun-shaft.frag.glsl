#include <film_frame>
#include <value_noise>
#include <little_house_sunlight>

const float FLOOR = 0.03;

uniform vec3 uEye;
uniform float uIntensity, uTime;
varying vec3 vPosition;

/** Across the shaft in xy, -1..1, and along it in z, in metres. */
vec3 pointInShaft(vec3 point) {
  float travelled = (point.z - uWindow.z) / uSunDirection.z;
  return vec3((point.xy - uSunDirection.xy * travelled - uWindow.xy) / uWindow.w, travelled);
}

vec3 directionInShaft(vec3 direction) {
  float travelled = direction.z / uSunDirection.z;
  return vec3((direction.xy - uSunDirection.xy * travelled) / uWindow.w, travelled);
}

/** Towards its sides the shaft fades, more so far from the window. */
float feather(vec3 inShaft) {
  vec2 place = inShaft.xy * 0.5 + 0.5;
  float width = 0.10 + 0.036 * inShaft.z;
  vec2 edges = smoothstep(0.0, width, place) * smoothstep(0.0, width, 1.0 - place);
  return edges.x * edges.y;
}

/** Smoke of two sizes that drifts through the light. */
float smokeAt(vec3 point) {
  float clouds = valueNoise(point * 1.5 + vec3(uTime * 0.05, -uTime * 0.035, uTime * 0.04));
  float wisps = valueNoise(point * 3.7 - vec3(uTime * 0.04, uTime * 0.03, 0.0));
  return 0.30 + 1.5 * clouds * wisps;
}

const vec2 NO_SHADE = vec2(1e3, 0.0);

/** The house stands in the haze: x = how far away, y = how much light is missing behind it. */
vec2 shadeOfHouse(vec3 ray) {
  if (uWallShade + uRoofShade <= 0.05) return NO_SHADE;
  vec2 house = crossBox(
    pointInHouse(uEye),
    directionInHouse(ray),
    vec3(-0.50, -0.02, -0.38),
    vec3(0.50, mix(0.40, 0.66, uRoofShade), 0.36)
  );
  if (house.y <= max(house.x, 0.0)) return NO_SHADE;
  float depth = smoothstep(0.0, 0.42, house.y - house.x);
  return vec2(house.x, depth * max(uWallShade * 0.55, uRoofShade * 0.9));
}

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec2 shaft = crossBox(
    pointInShaft(uEye), directionInShaft(ray), vec3(-1.0, -1.0, 0.12), vec3(1.0, 1.0, LENGTH)
  );
  float start = max(shaft.x, 0.0);
  float end = shaft.y;
  if (ray.y < 0.0) end = min(end, (FLOOR - uEye.y) / ray.y);
  vec2 bench = crossBox(uEye, ray, uBenchMin, uBenchMax);
  if (bench.y > max(bench.x, 0.0)) end = min(end, bench.x);
  if (end <= start) discard;

  vec2 house = shadeOfHouse(ray);
  float stride = (end - start) / float(STEPS);
  float jitter = hash13(vec3(gl_FragCoord.xy, filmFrame(uTime)));
  float light = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float along = start + (float(i) + jitter) * stride;
    vec3 point = uEye + ray * along;
    float girih = girihAt(point, 2.1);
    if (girih <= 0.003) continue;
    vec3 inShaft = pointInShaft(point);
    light += girih * feather(inShaft) * smokeAt(point) * exp(-inShaft.z * 0.16)
      * (1.0 - house.y * smoothstep(house.x, house.x + 0.3, along));
  }

  // smoke is brightest when one looks towards the sun
  float towardsSun = max(dot(ray, -uSunDirection), 0.0);
  float scatter = 0.42 + 1.5 * towardsSun * towardsSun * towardsSun;
  float haze = light * stride * scatter * smoothstep(0.0, 0.25, end - start);
  gl_FragColor = vec4(uSunColor * uIntensity * min(haze, 4.0), 1.0);
}
