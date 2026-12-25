uniform float uEroded;

/**
 * The wind takes him from the horns down, the windward side first. What it tears off sinks into a
 * long plume along the ground.
 */
void erode(inout Grain grain) {
  if (uEroded <= 0.0001) return;
  vec3 rest = grain.restPosition;
  vec4 random = grain.random;
  float patches = 0.5 + 0.5 * sin(rest.x * 2.1 + 3.0 * sin(rest.y * 1.7) + rest.z * 2.0);
  float delay = 0.46 * (1.0 - grain.height)
    + 0.30 * clamp(grain.bodyPosition.x * 0.16 + 0.5, 0.0, 1.0)
    + 0.18 * patches
    + 0.06 * grain.seed;
  float front = uEroded * 2.0 - delay;
  grain.loosened = smoothstep(-0.16, 0.0, front);
  grain.torn = clamp(front, 0.0, 1.0);
  float torn = grain.torn;
  if (torn <= 0.0) return;

  vec3 position = grain.position;
  vec3 eddies = flow(position * 0.75 + vec3(-uTime * 0.7, 0.0, uTime * 0.3));
  float run = torn * 0.55 + torn * torn * 7.6 * (0.50 + 0.75 * random.y);
  position.x += run;
  position.z += 0.12 * run;
  float ground = groundAt(clamp(position.xz, vec2(-7.0, -12.0), vec2(7.0, -1.2))) + 0.02;
  float plumeHeight = ground + 0.12 + position.y * (0.20 + 0.26 * random.z * random.z)
    + 0.16 * sin(position.x * 1.5 - uTime * 1.7 + random.x * 1.2);
  position.y = mix(position.y, plumeHeight, smoothstep(0.05, 0.90, torn));
  position += eddies * torn * vec3(0.45, 0.26, 0.45) * (0.4 + torn);
  position.y = max(position.y, ground);
  grain.position = position;

  // the plume thins out into shreds
  float shreds = 1.0 - smoothstep(0.34, 0.58, texture2D(uNoise, cloudUv(position)).r);
  float thinned = torn * 0.42 - 0.03 + smoothstep(0.03, 0.30, torn) * shreds * 0.50;
  grain.size *= (1.0 - smoothstep(0.86, 1.0, torn)) * (1.0 - smoothstep(5.6, 7.4, position.x));
  grain.size *= step(thinned / uGrainSize, fract(grain.more.z * 5.3 + grain.seed));

  grain.heading = vec3(1.0, -0.30 * (1.0 - torn), 0.12);
  vec3 plumeNormal = vec3(0.42, 0.62, 0.30) + eddies * 0.45;
  grain.normal = normalize(mix(grain.normal, plumeNormal, smoothstep(0.0, 0.22, torn)) + 1e-4);
  grain.solid *= 1.0 - smoothstep(0.0, 0.14, torn);
}
