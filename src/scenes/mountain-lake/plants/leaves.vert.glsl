#include <mountain_lake_stage_lamps>
#include <mountain_lake_tree_sway>

/** foot of the trunk */
uniform vec3 uTree;
uniform float uLeafSize;
/** in Blender axes */
attribute vec3 aPlace, aDirection;
/** random turn around the stalk, 0..1 */
attribute float aTwist;
attribute float aSize;
/** how much of the sky the leaf sees through the others, 0..1 */
attribute float aOpenness;
attribute float aSeed;
varying vec3 vPosition, vNormal;
/** place on the leaf: across and along, in metres */
varying vec2 vOnLeaf;
varying float vTwist, vOpenness, vSeed;
/** share of each stage lamp that reaches the leaf */
varying vec4 vReached;

/** The crown stands in its own light: a lamp reaches the leaves on its side. */
float reachedBy(vec3 toLamp, vec3 outwards) {
  return 0.30 + 0.70 * smoothstep(-0.55, 0.45, dot(outwards, toLamp));
}

void main() {
  float time = uWindTime;
  vec3 place = fromBlender(aPlace) - uTree;
  vec3 windPull = vec3(uWindDirection.x * 0.32, -0.06, uWindDirection.y * 0.32) * uGust;
  vec3 tremble = 0.16 * (0.4 + uGust) * vec3(
    sin(time * 2.7 + aTwist * 30.0),
    cos(time * 2.2 + aSeed * 40.0),
    sin(time * 3.1 + aSeed * 50.0)
  );
  vec3 along = normalize(fromBlender(aDirection) + windPull + tremble);

  vec3 reference = abs(along.y) < 0.94 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 level = normalize(cross(reference, along));
  float gust = uGust * (0.6 + 0.8 * sin(time * 1.1 - place.x * 2.0 - place.y * 0.8 + aSeed * 2.0));
  float flutter = (0.18 + 0.85 * max(gust, 0.0)) * sin(time * (7.5 + 6.0 * aSeed) + aTwist * 40.0);
  float turn = aTwist * 6.2832 + flutter;
  vec3 across = level * cos(turn) + cross(along, level) * sin(turn);
  vec3 up = cross(across, along);

  vec3 onLeaf = across * position.x + along * position.y + up * position.z;
  vPosition = sway(place) + onLeaf * aSize * uLeafSize + uTree;
  vNormal = across * normal.x + along * normal.y + up * normal.z;
  vOnLeaf = position.xy;
  vTwist = aTwist;
  vOpenness = aOpenness;
  vSeed = aSeed;

  vec3 outwards = vec3(place.x - 0.02 * place.y, (place.y - 3.0) * 0.28, place.z) / 0.62;
  vReached = (0.55 + 0.45 * aOpenness) * vec4(
    reachedBy(TO_SIDE_LAMP, outwards),
    reachedBy(TO_ROSE_LAMP, outwards),
    reachedBy(TO_BLUE_LAMP, outwards),
    reachedBy(TO_FRONT_LAMP, outwards)
  );
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
