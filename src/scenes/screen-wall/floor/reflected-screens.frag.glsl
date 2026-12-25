#include <value_noise>
#include <screen_wall_screen_picture>
#include <screen_wall_wet_floor>

uniform float uPower;
varying vec2 vUv;
varying vec3 vPosition;
flat varying int vScreen;

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec3 onFloor = surfaceUnder(ray, 0.0);
  float ripple = valueNoise(vec3(onFloor.x * 3.0, 0.0, onFloor.z * 9.0)) - 0.5;
  vec2 uv = vUv + vec2(0.02, 0.09) * ripple;
  bool isInside = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
  // these screens never show what fills the wall, so their place on it does not matter
  vec3 color = isInside ? screenPicture(vScreen, Spot(uv, vec2(0.0), 2.6, 2.0)) : vec3(0.0);
  gl_FragColor = vec4(color * uPower * mirrorLevel(onFloor, ray), 1.0);
}
