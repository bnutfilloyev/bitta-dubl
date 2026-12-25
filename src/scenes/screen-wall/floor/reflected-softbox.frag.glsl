#include <value_noise>
#include <screen_wall_wet_floor>

uniform float uPower;
varying vec3 vPosition;
varying vec2 vUv;

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec3 onFloor = surfaceUnder(ray, 0.0);
  float ripple = valueNoise(vec3(onFloor.x * 5.0, 1.0, onFloor.z * 13.0)) - 0.5;
  vec2 uv = vUv * (1.0 + 2.0 * MARGIN) - MARGIN + vec2(0.016, 0.05) * ripple;
  vec2 inside = smoothstep(-0.05, 0.09, uv) * (1.0 - smoothstep(0.91, 1.05, uv));
  vec2 fromSeam = abs(fract(uv * vec2(10.0, 4.0)) - 0.5);
  float seams = 1.0 - 0.35 * smoothstep(0.42, 0.49, max(fromSeam.x, fromSeam.y));
  vec3 color = vec3(1.0, 0.95, 0.88) * 1.5 * inside.x * inside.y * seams;
  gl_FragColor = vec4(color * uPower * mirrorLevel(onFloor, ray), 1.0);
}
