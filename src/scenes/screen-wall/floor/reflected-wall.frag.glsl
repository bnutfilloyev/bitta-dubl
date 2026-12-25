#include <value_noise>
#include <screen_wall_wall_picture>
#include <screen_wall_wet_floor>

uniform float uPower;
varying vec3 vPosition;

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec3 onFloor = surfaceUnder(ray, 0.0);
  float reach = length(vPosition - onFloor);
  vec2 fromCenter = vPosition.xz - uWallCenter;

  // the film of water ripples, and it smears the picture upwards the further away the wall is
  float angle = atan(fromCenter.x, -fromCenter.y);
  float height = -vPosition.y;
  angle += (valueNoise(vec3(onFloor.x * 4.0, 3.0, onFloor.z * 11.0)) - 0.5) * reach * 0.0022;
  height += (valueNoise(vec3(onFloor.x * 5.0 + 9.0, 7.0, onFloor.z * 17.0)) - 0.5) * reach * 0.012;
  float roughness = mix(0.046, 0.014, smoothstep(0.36, 0.60, puddles(onFloor)));
  float dither = hash13(vec3(gl_FragCoord.xy, 1.0));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float offset = ((float(i) + dither) / float(SAMPLES) * 2.0 - 1.0) * roughness * reach;
    float sideways = 0.10 * (fract(float(i) * 0.618) - 0.5);
    sum += wallPicture(angle + offset * sideways, height + offset * 2.1, 2.1);
  }
  gl_FragColor = vec4(sum / float(SAMPLES) * mirrorLevel(onFloor, ray) * uPower, 1.0);
}
