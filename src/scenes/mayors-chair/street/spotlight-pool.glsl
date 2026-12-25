/** 0..1, brightness of the spotlight on the ground */
uniform float uSpotlight;
/** the chair in set space: x and z, and the cosine and sine of its turn */
uniform vec2 uChairPlace, uChairTurn;
/** in metres, softer the higher the chair floats */
uniform float uShadowBlur;

/** Distance to the seat of the chair seen from above, a box with round corners. */
float distanceToChair(vec2 offset) {
  vec2 turned = vec2(
    offset.x * uChairTurn.x - offset.y * uChairTurn.y,
    offset.x * uChairTurn.y + offset.y * uChairTurn.x
  );
  vec2 beside = abs(turned) - vec2(0.40, 0.36);
  return length(max(beside, 0.0)) + min(max(beside.x, beside.y), 0.0) - 0.10;
}

/** The spotlight lands on the ground, with the shadow of the floating chair in it. */
vec3 spotlightPool(vec3 light, vec4 texel) {
  vec3 point = positionInSet();
  if (uSpotlight <= 0.003 || point.y >= 0.5) return light;
  vec2 fromChair = point.xz - uChairPlace;
  float amount = uSpotlight
    * (1.0 - smoothstep(1.10, 1.42, length(fromChair)))
    * smoothstep(-uShadowBlur, uShadowBlur, distanceToChair(fromChair))
    * (1.0 - smoothstep(0.25, 0.45, point.y));
  if (amount <= 0.002) return light;

  // the baked light divided by its brightness stands in for the colour of the ground
  vec3 albedo = (light + 0.0015) / (dot(light, vec3(0.33)) + 0.006);
  vec3 hue = albedo / max(albedo.r, max(albedo.g, albedo.b));
  float grit = 0.55 + 0.9 * texel.g + 0.3 * valueNoise2d(point.xz * 40.0);
  return light
    + amount * albedo * mix(vec3(1.0), hue, 0.6) * vec3(1.0, 0.84, 0.58) * grit * 0.38;
}
