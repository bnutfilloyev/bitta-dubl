#include <crew_chairs>
attribute float aMaterial;
/** the bulb in set space */
attribute vec3 aPlace;
/** the lamp of the row that it burns with */
attribute float aLamp;
/** 1 = hangs from the pipe, 0 = is fixed */
attribute float aHangs;
uniform vec2 uSwing[CHAIRS];
uniform float uLampLevel[CHAIRS];
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying vec3 vFromBulb;
varying float vMaterial;
varying float vLevel;

void main() {
  int lamp = int(aLamp + 0.5);
  vMaterial = aMaterial;
  vLevel = uLampLevel[lamp];
  vFromBulb = position;
  vec3 place = position + aPlace;
  place.xz += uSwing[lamp] * (float(PIPE_HEIGHT) - place.y) * aHangs;
  vNormalWorld = normalize(mat3(modelMatrix) * normal);
  vec4 world = modelMatrix * vec4(place, 1.0);
  vPositionWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
