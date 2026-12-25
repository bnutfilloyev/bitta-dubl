/** Streaks of the nine lamps, longer the rougher the paint is. */
vec3 lampStreaks(vec3 toCamera, float roughness) {
  float spread = roughness * roughness;
  vec3 streaks = vec3(0.0);
  for (int i = 0; i < CHAIRS; i++) {
    if (uLampLight[i].r == 0.0) continue;
    vec3 toBulb = uBulbs[i] - vPositionWorld;
    float distanceSquared = dot(toBulb, toBulb);
    toBulb *= inversesqrt(distanceSquared);
    vec3 halfway = normalize(toBulb + toCamera);
    float lobe = halfway.y * halfway.y * (spread - 1.0) + 1.0;
    streaks += uLampLight[i] * (spread / (lobe * lobe) * toBulb.y / (distanceSquared + 1.2));
  }
  return streaks * vec3(1.0, 0.60, 0.27);
}

/** The evening sky in the door, seen in the floor: a sheet that gets softer with the distance. */
vec3 doorReflection(vec3 place, vec3 ray) {
  if (ray.z >= -0.03) return vec3(0.0);
  float way = (uDoor.z - place.z) / ray.z;
  if (way <= 0.0) return vec3(0.0);
  vec2 hit = place.xy + ray.xy * way;
  float blur = 0.10 + way * 0.055;
  float opening = smoothstep(uDoor.left - blur, uDoor.left + blur, hit.x)
    * (1.0 - smoothstep(uDoor.right - blur, uDoor.right + blur, hit.x))
    * (1.0 - smoothstep(uDoor.top - blur, uDoor.top + blur, hit.y));
  vec3 sky = mix(vec3(0.80, 0.34, 0.13), vec3(0.07, 0.16, 0.46), smoothstep(0.7, 1.9, hit.y));
  return sky * opening;
}

/** The floor of the hall is painted black and worn to a sheen. */
vec3 floorSheen() {
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  vec3 place = placeInSet();
  float fineWear = valueNoise(vPositionWorld * 5.3);
  float boards = valueNoise(vec3(vPositionWorld.x * 7.0, 0.0, vPositionWorld.z * 26.0));
  float wear = valueNoise(vPositionWorld * 1.1) * 0.42 + fineWear * 0.42 + boards * 0.16;

  vec3 bump = normalize(vec3((boards - 0.5) * 0.045, 1.0, (fineWear - 0.5) * 0.045));
  vec3 ray = mat3(uWorldToSet) * reflect(-toCamera, bump);
  vec3 sheen = lampStreaks(toCamera, mix(0.10, 0.24, wear)) * 1.1
    + doorReflection(place, ray) * uEvening * 0.9;

  float fresnel = 0.04 + 0.96 * pow(max(1.0 - clamp(toCamera.y, 0.0, 1.0), 0.0), 5.0);
  float painted = (1.0 - smoothstep(6.6, 8.1, abs(place.x)))
    * (1.0 - smoothstep(3.6, 5.1, place.z)) * (1.25 - 0.8 * wear);
  return sheen * fresnel * painted;
}
