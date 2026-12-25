uniform mat4 uWorldToSet;

/** Where the cap stood during the bake, x and z in set space. */
const vec2 CAP_SPOT = vec2(-0.014, -5.612);

/** The cloth under the cap was baked black. It gets its red back, for when the cap rises. */
vec3 patchCloth(vec3 light) {
  vec3 point = (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
  float underCap = 1.0 - smoothstep(0.172, 0.205, length(point.xz - CAP_SPOT));
  float onTabletop = step(0.6, point.y);
  float weave = 0.8 + 0.4 * valueNoise(vPositionWorld * vec3(55.0, 9.0, 55.0));
  vec3 redCloth = vec3(0.36, 0.062, 0.055) * weave;
  return mix(light, redCloth * uPower * uTint, underCap * onTabletop);
}
