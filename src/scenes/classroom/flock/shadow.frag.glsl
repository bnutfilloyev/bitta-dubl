#include <classroom_sunlight>

varying vec3 vPoint;

/** Only a plane in the sun has a shadow. */
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, sunAt(vPoint) * 0.62);
}
