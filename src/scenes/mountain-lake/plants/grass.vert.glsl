#include <value_noise>
#include <mountain_lake_measures>

uniform float uWindTime, uGust;
uniform vec2 uWindDirection;
/** in Blender axes */
attribute vec3 aPlace;
/** radians */
attribute float aTurn;
attribute float aHeight;
attribute float aSeed;
/** baked light of the four stage lamps */
attribute vec4 aLight;
varying vec3 vPosition, vNormal;
varying float vSeed;
/** 0 = root, 1 = tip */
varying float vAlong;
varying vec4 vLight;

void main() {
  float blade = position.z;
  float along = position.y;
  float angle = aTurn + blade * 2.4;
  float height = aHeight * (0.55 + 0.45 * abs(sin(blade * 3.3 + aTurn * 7.0)));
  float slant = 0.30 + 0.55 * abs(sin(blade * 1.7 + aTurn * 3.0));
  vec3 outwards = vec3(cos(angle), 0.0, -sin(angle));
  vec3 across = vec3(-outwards.z, 0.0, outwards.x);
  vec3 root = fromBlender(aPlace) + outwards * 0.012 * mod(blade, 3.0);

  float gust = valueNoise(
    vec3(root.x * 0.75 - uWindTime * 1.35, root.z * 0.8, uWindTime * 0.22)
  );
  float push = (0.10 + 0.62 * gust * gust) * (0.55 + 0.75 * uGust)
    + 0.05 * sin(uWindTime * 5.0 + aTurn * 20.0 + blade);
  vec3 pushed = push * vec3(uWindDirection.x, -0.34, uWindDirection.y);

  float bent = height * along * along;
  float halfWidth = 0.0046 * (1.0 - along * 0.35) * step(along, 0.9);
  vPosition = root + outwards * slant * bent + pushed * bent * 1.25
    + vec3(0.0, height * along * (1.0 - 0.22 * along), 0.0) + across * position.x * halfWidth;

  vec3 growth = normalize(
    outwards * slant * (along + 0.2) * 2.0
      + vec3(push * uWindDirection.x, 1.0, push * uWindDirection.y)
  );
  vNormal = normalize(cross(across, growth) + vec3(0.0, 0.55, 0.0));
  vSeed = aSeed;
  vAlong = along;
  vLight = aLight;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
