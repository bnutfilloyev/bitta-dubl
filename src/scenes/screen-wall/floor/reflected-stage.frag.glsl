#include <value_noise>
#include <screen_wall_baked_light>
#include <screen_wall_wet_floor>

uniform float uPower;
varying vec3 vPosition;
varying vec2 vUv;

void main() {
  // what stands right on the floor would flicker against it
  if (vPosition.y > -0.01) discard;
  vec3 ray = normalize(vPosition - uEye);
  vec3 light = bakedLight(vUv) * mirrorLevel(surfaceUnder(ray, 0.0), ray);
  gl_FragColor = vec4(light * uPower, 1.0);
}
