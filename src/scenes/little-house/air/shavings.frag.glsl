#include <value_noise>
#include <little_house_lantern>
#include <little_house_skylight>

uniform float uPower;
uniform vec3 uTint, uHouseLampColor;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vGrain;

void main() {
  vec3 normal = normalize(gl_FrontFacing ? vNormal : -vNormal);
  vec3 wood = vec3(0.56, 0.37, 0.20) * (0.78 + 0.40 * valueNoise(vec3(vGrain, 1.0)));

  vec3 light = skylightOn(normal) * mix(0.45, 1.0, smoothstep(-0.6, 0.8, normal.y)) * uTint;
  // thin wood lets some of the sun through
  float lambert = dot(normal, -uSunDirection);
  light += uSunColor * sunAt(vPosition) * (max(lambert, 0.0) + 0.35 * max(-lambert, 0.0));

  vec3 toLamp = vec3(0.0, 0.2, 0.0) - pointInHouse(vPosition);
  float onBench = smoothstep(uBenchMax.y - 0.03, uBenchMax.y, vPosition.y);
  light += uHouseLampColor * 0.03 / (0.15 + dot(toLamp, toLamp)) * onBench;
  if (uLanternColor.r > 0.004) light += uLanternColor * lanternAt(vPosition, 1.0).level * 0.45;
  gl_FragColor = vec4(wood * light * uPower, 1.0);
}
