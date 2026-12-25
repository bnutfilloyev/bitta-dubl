#include <crew_chairs>
#include <crew_light_cone>
#include <off_screen>
attribute float aLamp;
uniform float uLampLevel[CHAIRS];
uniform vec3 uBulbs[CHAIRS];
uniform vec3 uAims[CHAIRS];
varying vec3 vPositionWorld;
varying vec3 vBulb;
varying vec3 vAim;
varying float vLevel;

void main() {
  int lamp = int(aLamp + 0.5);
  vLevel = uLampLevel[lamp];
  vBulb = uBulbs[lamp];
  vAim = uAims[lamp];
  if (vLevel < 0.004) {
    gl_Position = OFF_SCREEN;
    return;
  }
  // far enough to reach the floor on the side where the way is longest
  float along = -position.y * 1.28 * vBulb.y / -vAim.y;
  float radius = MOUTH + along * WIDENING;
  vPositionWorld = vBulb + vAim * along;
  // both shapes are a little too wide, the fragment shader finds the true edge of the cone
#ifdef FAR_HALF
  vec3 side = normalize(cross(vAim, cameraPosition - vBulb));
  vPositionWorld += side * position.x * radius * 1.12;
#else
  vec3 side = normalize(cross(vAim, vec3(0.0, 0.0, 1.0)));
  vPositionWorld -= (side * position.x + cross(vAim, side) * position.z) * radius * 1.03;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vPositionWorld, 1.0);
}
