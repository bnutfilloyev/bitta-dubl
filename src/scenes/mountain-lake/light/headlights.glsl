/** The two headlights of the truck, in set space. */
uniform vec3 uHeadlights[2];
uniform vec3 uHeadlightDirection;
uniform float uHeadlightLevel;
/** the trunk where the beams cross it, x and z */
uniform vec2 uTrunk;
/**
 * The scarf as each headlight sees it, one row per lamp and one column per direction:
 * height of its middle and half its width (as slopes), distance, and 1 where there is cloth.
 */
uniform sampler2D uScarfShadow;

/** The lamps look to -x. All directions on that side fit in one row, see scarf/shadow.ts. */
float shadowColumn(vec3 ray) {
  float slope = ray.z / max(-ray.x, 0.02);
  return clamp(slope / (1.0 + abs(slope)) * 0.5 + 0.5, 0.004, 0.996);
}

/** What the light has met on its way: the wool lets red through, the trunk almost nothing. */
vec3 passedAt(int lamp, vec3 ray) {
  float reach = max(length(ray.xz), 1e-3);
  vec4 scarf = texture2D(uScarfShadow, vec2(shadowColumn(ray), (float(lamp) + 0.5) / 2.0));
  float offMiddle = abs(ray.y / reach - scarf.x);
  float behindScarf = scarf.a
    * (1.0 - smoothstep(scarf.y - 0.020, scarf.y + 0.030, offMiddle))
    * smoothstep(scarf.z + 0.02, scarf.z + 0.10, reach);

  vec2 toTrunk = uTrunk - uHeadlights[lamp].xz;
  vec2 direction = ray.xz / reach;
  float along = dot(toTrunk, direction);
  float beside = abs(toTrunk.x * direction.y - toTrunk.y * direction.x);
  float behindTrunk = (1.0 - smoothstep(0.030, 0.060, beside))
    * smoothstep(along, along + 0.08, reach);
  return mix(vec3(1.0), vec3(0.86, 0.016, 0.012), behindScarf) * (1.0 - 0.94 * behindTrunk);
}

/** Light of both headlights at a point. `towards` is the way it comes from. */
vec3 headlightsAt(vec3 point, out vec3 towards) {
  vec3 light = vec3(0.0);
  towards = vec3(0.0, 1e-4, 0.0);
  if (uHeadlightLevel < 0.003) return light;
  for (int lamp = 0; lamp < 2; lamp++) {
    vec3 ray = point - uHeadlights[lamp];
    float reach = max(length(ray), 1e-3);
    vec3 direction = ray / reach;
    float inBeam = dot(direction, uHeadlightDirection);
    // a wide dim cone with a bright one inside
    float strength = 0.26 * smoothstep(0.80, 0.96, inBeam)
      + 0.80 * smoothstep(0.925, 0.996, inBeam);
    strength /= 0.30 + reach * reach * 0.085;
    if (strength <= 0.0005) continue;
#ifdef IS_SCARF
    // the shadow map is too coarse for the cloth to shade itself
    light += strength;
#else
    light += strength * passedAt(lamp, ray);
#endif
    towards -= direction * strength;
  }
  towards /= max(length(towards), 1e-4);
  return light * uHeadlightLevel * vec3(1.0, 0.80, 0.55);
}
