#include <value_noise>

uniform float uFilmTime, uBrightness;

varying float vSide, vAlong, vPassedAt, vScale, vIsYellow;
varying float vPresence;
varying float vDistance;

const vec3 WHITE = vec3(1.0, 0.95, 0.86);
const vec3 YELLOW = vec3(1.0, 0.70, 0.16);
/** in film time */
const float TRAIL_LENGTH = 0.058;

void main() {
  // 0 behind the drawing, 1 where the trail has faded
  float age = (uFilmTime - vPassedAt) / TRAIL_LENGTH - (0.10 + 0.10 * vScale);
  if (age < 0.0 || age > 1.0) discard;

  float place = fract(vAlong / 0.30);
  float dash = smoothstep(0.0, 0.05, place) * (1.0 - smoothstep(0.50, 0.55, place));
  float grain = valueNoise(vec3(vAlong * 130.0, vSide * 4.0, 3.0)) * 0.6
    + valueNoise(vec3(vAlong * 380.0, vSide * 11.0, 5.0)) * 0.4;
  float line = vPresence * dash * (1.0 - smoothstep(0.42, 0.62, abs(vSide)))
    * smoothstep(0.24 + 0.4 * age, 0.5 + 0.4 * age, grain + 0.12)
    * (1.0 - age) * smoothstep(0.0, 0.06, age) * smoothstep(0.3, 0.9, vDistance);

  vec3 light = mix(WHITE, YELLOW, vIsYellow) * line * uBrightness * 0.85;
  gl_FragColor = vec4(light, clamp(line * 0.7 * min(uBrightness, 1.0), 0.0, 1.0));
}
