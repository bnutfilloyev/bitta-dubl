/** Width of the glare around a bulb, in metres. */
const float WIDTH = 0.34;

uniform float uCanvasHeight;

void main() {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  // in front of the glass of the bulb
  view.z += 0.05;
  float pixels = WIDTH * projectionMatrix[1][1] * uCanvasHeight * 0.5 / max(-view.z, 0.1);
  gl_PointSize = min(pixels, 220.0);
  gl_Position = projectionMatrix * view;
}
