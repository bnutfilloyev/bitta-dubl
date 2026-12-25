#include <laboratory_bubble>
uniform vec3 uSparkleColor;
uniform float uPresence;
varying float vBrightness;

void main() {
  vec3 bubble = bubbleAt(gl_PointCoord);
  float light = bubble.x * 0.28 + bubble.y * 0.6 + bubble.z * 0.04;
  gl_FragColor = vec4(uSparkleColor * light * vBrightness * uPresence, 1.0);
}
