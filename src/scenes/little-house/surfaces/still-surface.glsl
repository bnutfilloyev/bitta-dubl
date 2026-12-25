/** 0..1, the soft shadow of the house grows with it */
uniform float uHouseShadow;

vec3 lanternOn(vec3 albedo, vec3 point, vec3 normal) {
  if (uLanternColor.r <= 0.004) return vec3(0.0);
  LanternLight lantern = lanternAt(point, 1.0);
  if (lantern.level <= 0.002) return vec3(0.0);
  float lambert = dot(directionInHouse(normal), lantern.toLamp);
  return albedo * uLanternColor * lantern.level
    * (0.16 + 0.84 * max(lambert, 0.0)) * smoothstep(-0.02, 0.10, lambert);
}

/** The lamp behind the door burnt a bright strip into this part of the bake. */
bool isDoorJamb(vec3 point, vec3 normal) {
  return abs(point.x + 1.47) < 0.11 && point.y > 0.09 && point.y < 2.06 && point.z < -9.04
    && (normal.x < -0.35 || point.x < -1.412);
}

/** For everything that stands still. TypeScript picks a `correctBake` for each part. */
vec3 relight(vec3 light, vec2 uv, vec3 facing, float grain, float lensDistance) {
  vec3 point = positionInSet();
  vec3 normal = mat3(uWorldToSet) * facing;
  vec3 albedo = albedoAt(uv, grain, lensDistance);
  vec3 maps = lightMapsAt(uv);
  if (isDoorJamb(point, normal)) light *= 0.12;
  correctBake(light, albedo, point, mix(1.0, maps.b, uHouseShadow));

  vec3 live = sunAndLampOn(albedo, point, normal, openToSun(point), maps.r, maps.g)
    + lanternOn(albedo, point, normal);
  return light + live * uPower;
}
