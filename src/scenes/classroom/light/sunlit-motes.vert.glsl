#include <floating_dust>
#include <classroom_sunlight>

attribute float aSeed;
uniform float uTime, uIntensity, uCanvasHeight;
varying vec3 vColor;

void main() {
  vec3 sway = swayOfMote(aSeed, uTime);
  vec3 cell = fract(position + vec3(0.006, -0.004, 0.005) * uTime * (0.4 + aSeed) + sway * 0.010);
  vec3 mote = vec3(cell.x * 10.0 - 5.0, cell.y * 3.3 + 0.05, -2.4 - cell.z * 8.0);
  float twinkle = twinkleOfMote(aSeed, uTime);

  vec4 view = modelViewMatrix * vec4(mote, 1.0);
  float brightness = (0.012 + sunAt(mote)) * twinkle * (0.3 + aSeed)
    * smoothstep(0.2, 0.9, -view.z);
  vColor = vec3(1.0, 0.80, 0.50) * uIntensity * brightness;
  float size = 2.3 * (0.5 + aSeed * aSeed * 2.0) * uCanvasHeight / 900.0
    * (3.4 / max(-view.z, 0.1));
  gl_PointSize = min(size + 0.6, 26.0);
  gl_Position = projectionMatrix * view;
}
