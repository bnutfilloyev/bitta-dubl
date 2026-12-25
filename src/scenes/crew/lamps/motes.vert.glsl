#include <crew_chairs>
/** the lamp it hangs under. A number after the last lamp means: anywhere in the hall */
attribute float aLamp;
attribute float aSeed;
uniform float uLampLevel[CHAIRS];
uniform float uTime, uIntensity, uCenterLight, uCanvasHeight;
varying vec3 vColor;

void main() {
  int lamp = int(aLamp + 0.5);
  float level = lamp < CHAIRS ? uLampLevel[lamp] : 0.0;
  vec3 sway = vec3(
    sin(uTime * 0.13 + aSeed * 40.0),
    sin(uTime * 0.17 + aSeed * 71.0) * 0.8 - 0.1,
    cos(uTime * 0.11 + aSeed * 23.0)
  );
  vec4 view = modelViewMatrix * vec4(position + sway * (0.10 + 0.16 * aSeed), 1.0);

  float twinkle = 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 1.8) + aSeed * 80.0);
  vec3 light = vec3(1.0, 0.76, 0.48) * level
    + vec3(1.0, 0.72, 0.42) * uCenterLight * 0.32
    + vec3(0.25, 0.42, 0.9) * 0.035;
  vColor = light * twinkle * (0.3 + aSeed) * uIntensity * smoothstep(0.3, 1.1, -view.z);
  float size = 2.3 * (0.5 + aSeed * aSeed * 2.0) * uCanvasHeight / 900.0;
  gl_PointSize = min(size * (3.2 / max(-view.z, 0.1)) + 0.5, 26.0);
  gl_Position = projectionMatrix * view;
}
