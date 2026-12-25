#include <value_noise>
#include <mountain_lake_road>

uniform float uLevel;
varying vec2 vOnStreak;
varying vec3 vPosition;

void main() {
  float x = (vOnStreak.x - 0.5) * 2.0;
  float y = (vOnStreak.y - 0.62) * 2.0;
  float shape = exp(-x * x * 7.0) * exp(-y * y * (y > 0.0 ? 5.0 : 3.2))
    * smoothstep(0.0, 0.1, vOnStreak.y)
    * (1.0 - smoothstep(1.10, 1.44, abs(acrossRoad(vPosition.xz))));
  float film = valueNoise(vPosition * vec3(3.0, 1.0, 3.0));
  float sparkle = valueNoise(vPosition * vec3(38.0, 1.0, 38.0))
    * valueNoise(vPosition * vec3(90.0, 1.0, 90.0));
  float wetness = film * 0.7 + sparkle * 0.75;
  gl_FragColor = vec4(vec3(1.0, 0.80, 0.55) * uLevel * shape * wetness * 1.5, 1.0);
}
