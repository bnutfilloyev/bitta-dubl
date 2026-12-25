#include <studio_room_light>
uniform sampler2D uDrawing;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  float chalk = texture2D(uDrawing, vUv).a;
  vec3 light = roomLight(vPosition, vec3(0.0, 0.0, 1.0), 0.0);
  gl_FragColor = vec4(vec3(0.82, 0.84, 0.78) * light * 1.7, chalk * 0.85);
}
