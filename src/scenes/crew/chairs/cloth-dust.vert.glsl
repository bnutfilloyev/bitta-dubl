#include <crew_chairs>
#include <off_screen>
// `position` is a place on the cloth: -1..1 across, 0..1 up, number of the chair
attribute vec4 aSeed;
/** age of the cloud of each chair, negative before its lamp strikes */
uniform float uAge[CHAIRS];
uniform vec3 uChairCenter[CHAIRS];
uniform vec3 uChairRight[CHAIRS];
uniform vec3 uChairFacing[CHAIRS];
uniform float uTime, uIntensity, uCanvasHeight;
varying vec3 vColor;

void main() {
  int chair = int(position.z + 0.5);
  // it rises where the paint has just arrived, from left to right
  float start = (position.x * 0.5 + 0.5) * 0.42;
  float life = (uAge[chair] - start) / (0.55 + 0.55 * aSeed.w);
  if (life <= 0.0 || life >= 1.0) {
    gl_Position = OFF_SCREEN;
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    return;
  }

  float flown = 1.0 - pow(1.0 - life, 2.2);
  vec3 mote = uChairCenter[chair]
    + uChairRight[chair] * (position.x * 0.27 + flown * (0.10 + 0.22 * aSeed.x))
    + uChairFacing[chair] * (0.015 + flown * (0.05 + 0.30 * aSeed.z * aSeed.z));
  mote.y += (position.y - 0.5) * 0.20 + flown * (0.10 * aSeed.y - 0.05) - 0.10 * life * life;
  mote += 0.012 * flown * vec3(
    sin(uTime * 0.7 + aSeed.x * 40.0),
    sin(uTime * 0.6 + aSeed.y * 50.0),
    cos(uTime * 0.5 + aSeed.z * 30.0)
  );

  vec4 view = modelViewMatrix * vec4(mote, 1.0);
  vColor = vec3(1.0, 0.74, 0.46) * uIntensity
    * smoothstep(0.0, 0.06, life) * pow(1.0 - life, 1.7)
    * (0.25 + aSeed.w * aSeed.w * 1.3) * smoothstep(0.3, 1.0, -view.z);
  float size = (1.1 + aSeed.x * aSeed.x * 4.2) * uCanvasHeight / 900.0;
  gl_PointSize = min(size * (3.0 / max(-view.z, 0.1)) + 0.4, 20.0);
  gl_Position = projectionMatrix * view;
}
