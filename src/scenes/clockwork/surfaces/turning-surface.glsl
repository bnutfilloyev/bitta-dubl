#include <clockwork_measures>

/** all in set space */
varying vec3 vPositionNow, vPositionBaked;
varying vec3 vNormalNow, vNormalBaked;

/** Light of the whole dial, taken from its nearest point. */
float dialLight(vec3 point, vec3 normal) {
  vec2 fromCenter = point.xy - DIAL_CENTER.xy;
  vec2 nearest = DIAL_CENTER.xy + fromCenter * min(1.0, 1.5 / max(length(fromCenter), 0.001));
  vec3 toDial = vec3(nearest, -11.4) - point;
  float distanceSquared = dot(toDial, toDial);
  return 150.0 * max(dot(normal, toDial), 0.0) / sqrt(distanceSquared + 0.01)
    / (distanceSquared + 2.5);
}

float lampLight(vec3 lamp, float power, vec3 point, vec3 normal) {
  vec3 toLamp = lamp - point;
  float distanceSquared = dot(toLamp, toLamp);
  return power * max(dot(normal, toLamp), 0.0) / sqrt(distanceSquared) / distanceSquared;
}

/** The two lamps that light the wheels from the front, as in blender/clockwork/lighting.py. */
float frontLight(vec3 point, vec3 normal) {
  return lampLight(vec3(4.9, 3.6, -1.7), 30.0, point, normal)
    + lampLight(vec3(-5.4, 5.2, -2.0), 10.0, point, normal);
}

/**
 * The baked light turns with the wheel, so it would come from the wrong side. It is scaled by what
 * this spot gets now against what it got when it was baked.
 */
vec3 daylightOn(vec3 light, vec3 hue, float grain) {
  vec3 normalNow = normalize(vNormalNow);
  vec3 normalBaked = normalize(vNormalBaked);
  float dialNow = dialLight(vPositionNow, normalNow);
  float dialBaked = dialLight(vPositionBaked, normalBaked);
  float now = dialNow + frontLight(vPositionNow, normalNow) + 0.35;
  float baked = dialBaked + frontLight(vPositionBaked, normalBaked) + 0.35;
  light *= clamp(now / baked, 0.10, 1.5);
  light += vec3(0.42, 0.80, 0.95) * min(max(dialNow - dialBaked, 0.0) * 0.018, 0.40) * uPower;

  // rolls the highlights off, so that a tooth in front of the dial does not flash
  float brightest = max(light.r, max(light.g, light.b));
  if (brightest > 0.45) {
    light *= (0.45 + 0.85 * (1.0 - exp(-(brightest - 0.45) * 0.62))) / brightest;
  }
  return light * mix(1.0, 0.62, uDusk);
}
