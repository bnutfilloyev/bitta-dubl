/** 0..1, how far the light that was baked in the finished house is right */
uniform float uHouseFinished;
varying float vSeated;

/** Little soft light gets under a board, down to the bench or into the room behind the walls. */
float occlusion(vec3 inHouse, vec3 normal) {
  float fromBelow = mix(0.42, 1.0, smoothstep(-0.35, 0.9, normal.y));
  float nearBench = mix(0.62, 1.0, smoothstep(0.0, 0.09, inHouse.y + max(normal.y, 0.0) * 0.1));
  float indoors = (1.0 - smoothstep(0.20, 0.335, inHouse.z))
    * smoothstep(0.02, 0.40, inHouse.y) * step(inHouse.y, 0.47);
  return fromBelow * nearBench * (1.0 - 0.55 * uWallShade * indoors);
}

float roofHeight(float depth) {
  return 0.505 + 0.245 * (1.0 - abs(depth + 0.005) / 0.425);
}

/** The shadow that the house throws on itself: right wall, back wall and roof as thin sheets. */
float openInHouse(vec3 inHouse) {
  vec3 toSun = directionInHouse(-uSunDirection);
  float open = 1.0;

  float toRightWall = (0.462 - inHouse.x) / max(toSun.x, 1e-3);
  if (toRightWall > 0.02) {
    vec3 hit = inHouse + toSun * toRightWall;
    // the wall ends at half height, above it is open
    float isWall = step(-0.33, hit.z) * step(hit.z, 0.11) * (1.0 - smoothstep(0.232, 0.242, hit.y));
    open *= 1.0 - uWallShade * isWall;
  }

  float toBackWall = (-0.335 - inHouse.z) / min(toSun.z, -1e-3);
  if (toBackWall > 0.02) {
    vec3 hit = inHouse + toSun * toBackWall;
    open *= 1.0 - uWallShade * step(abs(hit.x), 0.47) * step(hit.y, 0.43);
  }

  vec3 ahead = inHouse + toSun * 0.10;
  bool isUnderRoof = inHouse.y < roofHeight(inHouse.z) - 0.012;
  if (isUnderRoof && abs(ahead.x) < 0.57 && abs(ahead.z) < 0.43) {
    float above = ahead.y - roofHeight(ahead.z);
    open *= 1.0 - uRoofShade * smoothstep(-0.004, 0.012, above);
  }
  return open;
}

/** A board is lit live while it flies. In its seat it takes over the light of the bake. */
vec3 relight(vec3 light, vec2 uv, vec3 facing, float grain, float lensDistance) {
  vec3 point = positionInSet();
  vec3 inHouse = pointInHouse(point);
  vec3 normal = mat3(uWorldToSet) * facing;
  vec3 albedo = albedoAt(uv, grain, lensDistance);
  vec3 maps = lightMapsAt(uv);

  float isPorchPost = step(0.30, inHouse.z) * step(0.048, inHouse.y) * step(inHouse.y, 0.386);
  float isBaked = vSeated * uHouseFinished * (1.0 - isPorchPost);
  vec3 soft = albedo * skylightOn(normal) * occlusion(inHouse, normal) * 1.75 * uPower * uTint;
  float bounce = 0.24 * max(dot(normal, vec3(0.80, -0.24, 0.55)), 0.0) + 0.02;

  vec3 live = sunAndLampOn(
    albedo, point, normal, openInHouse(inHouse), mix(bounce, maps.r, isBaked), maps.g
  );
  return mix(soft, light, isBaked) + live * uPower;
}
