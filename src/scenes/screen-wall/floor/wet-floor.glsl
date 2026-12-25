uniform vec3 uEye;

/** Where a line of sight that goes down meets a level surface. */
vec3 surfaceUnder(vec3 ray, float height) {
  return uEye + ray * ((uEye.y - height) / max(-ray.y, 1e-3));
}

/** 0..1, large patches of the floor are wetter than others */
float puddles(vec3 onFloor) {
  return fbm(vec3(onFloor.x * 0.55, 1.0, onFloor.z * 0.55));
}

/** How much of the light that comes along a line of sight the floor mirrors at this place. */
float mirrorLevel(vec3 onFloor, vec3 ray) {
  float fresnel = 0.045 + 0.955 * pow(1.0 - clamp(-ray.y, 0.0, 1.0), 5.0);
  float wet = mix(0.55, 1.0, smoothstep(0.34, 0.58, puddles(onFloor)));
  float wiped = 0.93 + 0.07 * valueNoise(vec3(onFloor.x * 7.0, 2.0, onFloor.z * 1.3));
  // dry towards the camera rail and the slabs of the sets on both sides
  float depth = -onFloor.z;
  float stage = smoothstep(0.0, 1.6, 5.35 + 0.5 * depth - abs(onFloor.x))
    * smoothstep(-5.0, -2.2, depth);
  return min(fresnel * 1.55, 1.0) * wet * wiped * stage;
}
