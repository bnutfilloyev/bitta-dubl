#include <value_noise>
#include <clockwork_sunlight>

const int STEPS = 8;

uniform vec3 uEye;
uniform mat4 uScreenToSet;
uniform float uTime;
varying vec2 vScreen;
flat varying vec2 vDepths;

/** Shafts drift through smoke of two sizes. */
float smokeAt(vec3 point) {
  float clouds = valueNoise(point * vec3(0.55, 0.8, 0.7) + vec3(uTime * 0.05, -uTime * 0.07, 2.0));
  float wisps = valueNoise(point * 2.3 + vec3(-uTime * 0.09, uTime * 0.05, 0.0));
  return 0.35 + 1.25 * clouds * (0.6 + 0.8 * wisps);
}

/** The light ends softly at the lens, the floor and the walls. The room is narrower in front. */
float roomAt(vec3 point) {
  float halfWidth = mix(6.9, 4.9, smoothstep(-5.6, -2.4, point.z));
  return smoothstep(0.25, 1.8, uEye.z - vDepths.x)
    * smoothstep(-0.1, 0.5, point.y)
    * smoothstep(0.0, 1.1, halfWidth - abs(point.x));
}

void main() {
  vec4 far = uScreenToSet * vec4(vScreen, 1.0, 1.0);
  vec3 ray = normalize(far.xyz / far.w - uEye);
  float inwards = min(ray.z, -0.08);
  vec3 start = uEye + ray * max((vDepths.x - uEye.z) / inwards, 0.0);
  float reach = clamp((vDepths.y - start.z) / inwards, 0.0, 5.0);

  float light = 0.0;
  for (int i = 0; i < STEPS; i++) {
    light += sunAt(start + ray * reach * (float(i) + 0.5) / float(STEPS), 1.0);
  }
  light /= float(STEPS);
  // more contrast between the shafts and the shadows
  light *= light * (0.35 + 2.1 * light);

  // smoke is brightest when one looks towards the sun
  float towardsSun = max(dot(ray, normalize(uSunPosition - start)), 0.0);
  float scatter = 0.07 + 0.30 * pow(towardsSun, 5.0) + 0.10 * pow(towardsSun, 40.0);
  float fade = exp(-max(start.z + 9.0, 0.0) * 0.085);
  float haze = max(light * reach * scatter * smokeAt(start), 0.0) * fade * roomAt(start);
  gl_FragColor = vec4(vec3(haze), 1.0);
}
