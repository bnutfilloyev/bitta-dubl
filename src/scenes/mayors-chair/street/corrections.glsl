/** the middle of the taxi, in world space */
uniform vec3 uTaxi;
/** 0..1, how far the side with the caption steps back */
uniform float uCaptionShade;

/** Under sodium light the white car would turn yellow. */
vec3 keepTaxiWhite(vec3 light) {
  float near = 1.0 - smoothstep(1.9, 2.7, length(vPositionWorld - uTaxi));
  return light * mix(vec3(1.0), vec3(1.45, 1.62, 1.95), near);
}

/** On the wall, the shadow of the bucket on the ladder looked like the head of a man. */
vec3 liftBucketShadow(vec3 light) {
  const vec3 LAMP = vec3(6.2, 3.8, -3.2);
  const vec3 BUCKET = vec3(6.15, 2.165, -7.08);
  const vec2 HALF_SIZE = vec2(0.115, 0.152);
  vec3 point = positionInSet();
  float towardsLamp = (BUCKET.z - point.z) / (LAMP.z - point.z);
  if (point.x <= 4.6 || point.z >= -7.2 || towardsLamp <= 0.0 || towardsLamp >= 1.0) return light;
  vec2 beside = abs(mix(point, LAMP, towardsLamp).xy - BUCKET.xy) - HALF_SIZE;
  float inShadow = 1.0 - smoothstep(-0.045, 0.045, max(beside.x, beside.y));
  return light * mix(vec3(1.0), vec3(2.7, 2.3, 1.9), inShadow);
}

vec3 shadeCaptionSide(vec3 light) {
  return light * (1.0 - uCaptionShade * smoothstep(1.5, 2.9, positionInSet().x));
}
