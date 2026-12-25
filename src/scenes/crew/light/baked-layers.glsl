#include <crew_chairs>
// The light was baked in three layers: the nine lamps together, the evening, and the light from
// the centre of the stage. Each texture holds sqrt(light / range).
uniform sampler2D uEveningLayer, uCenterLayer;
uniform float uEveningRange, uCenterRange, uEvening, uCenterLight;
/** 1 = the middle of the centre layer was too bright for the red and the green of its texture */
uniform float uCenterIsClipped;
uniform mat4 uWorldToSet;
uniform vec3 uEye;

/** The edges of the door and its place in the depth of the hall, in set space. */
struct Door {
  float left, right, top, z;
};
uniform Door uDoor;

/** the bulbs of the nine lamps, in world space */
uniform vec3 uBulbs[CHAIRS];
/** from the seat up to the bulb */
uniform vec3 uLampAxes[CHAIRS];
/** colour and brightness of each lamp at this moment */
uniform vec3 uLampLight[CHAIRS];

vec3 placeInSet() {
  return (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
}

/**
 * How much of the lamp layer shows. The lamps strike one by one but share a texture, so each
 * counts by the part it has in the light of this point.
 */
vec3 litLamps() {
  vec3 normal = normalize(vNormalWorld);
  if (dot(normal, cameraPosition - vPositionWorld) < 0.0) normal = -normal;
  vec3 lit = vec3(0.0);
  float total = 1e-4;
  for (int i = 0; i < CHAIRS; i++) {
    vec3 toBulb = uBulbs[i] - vPositionWorld;
    float distanceSquared = dot(toBulb, toBulb) + 0.01;
    float perMetre = inversesqrt(distanceSquared);
    float cone = smoothstep(0.80, 0.93, dot(toBulb, uLampAxes[i]) * perMetre) * 20.0 + 1.0;
    float lambert = 0.22 + 0.78 * max(dot(normal, toBulb) * perMetre, 0.0);
    float share = cone * lambert / distanceSquared;
    lit += uLampLight[i] * share;
    total += share;
  }
  return lit / total;
}

/** Restores the warm colour where red and green have hit the end of the scale. Blue has not. */
vec3 unclipped(vec3 light) {
  float clipped = smoothstep(0.45, 0.50, light.b / uCenterRange) * uCenterIsClipped;
  return mix(light, light.b * vec3(2.05, 1.60, 1.0), clipped);
}

/** The light from the centre is a pool on the empty floor. Little of it reaches the chairs. */
float centerPool(vec2 place) {
  float fromMiddle = length(place * vec2(1.0, 0.86) + vec2(0.2, 0.6));
  float pool = 0.34 + 0.66 * (1.0 - smoothstep(2.2, 8.0, fromMiddle));
  return pool * mix(1.0, 0.30, smoothstep(0.2, 4.2, place.y));
}

vec3 bakedLayers(vec3 lampLayer, vec2 uv) {
  vec3 evening = texture2D(uEveningLayer, uv).rgb;
  vec3 center = texture2D(uCenterLayer, uv).rgb;
  return lampLayer * litLamps()
    + evening * evening * uEveningRange * uEvening
    + unclipped(center * center * uCenterRange) * uCenterLight * centerPool(placeInSet().xz);
}
