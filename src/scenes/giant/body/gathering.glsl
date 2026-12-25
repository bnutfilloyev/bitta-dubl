uniform float uBlown;

const float WHIRLWIND_HEIGHT = 6.1;
const float THIRD_OF_TURN = 2.0944;

/** Runs over the ground in the wind. */
vec3 runningSand(Grain grain, out float shown) {
  vec4 random = grain.random;
  vec4 more = grain.more;
  float way = fract(random.x + (0.055 + 0.085 * random.y) * (uTime + 0.5 * uBlown));
  vec3 position = vec3(mix(-7.6, 7.6, way), 0.0, -mix(1.5, 11.6, more.x));
  position.z += 0.35 * sin(position.x * 1.1 + more.y * 6.0)
    + 0.10 * sin(position.x * 3.3 + uTime * 0.7 + more.z * 6.0);
  float leap = pow(random.z, 5.0) * 0.42
    + pow(random.w, 2.0) * 0.05 * (1.0 + sin(position.x * 4.0 + uTime * 3.0 + more.w * 6.0));
  position.y = groundAt(position.xz) + 0.012 + leap;

  // it runs in gusts, not evenly spread
  float gusts = texture2D(uNoise, position.xz * vec2(0.10, 0.42) - vec2(uTime * 0.05, 0.0)).r;
  shown = smoothstep(0.0, 0.06, way)
    * (1.0 - smoothstep(5.6, 6.9, abs(position.x)))
    * (1.0 - smoothstep(-2.4, -1.5, position.z))
    * smoothstep(0.50, 0.72, gusts + 0.25 * (random.w - 0.5));
  return position;
}

/** Waits in a ring round his place until the whirlwind takes it. */
vec3 waitingSand(Grain grain) {
  float angle = grain.more.x * 6.2832;
  float radius = 0.9 + 1.9 * grain.random.z;
  vec3 position = uGiantPosition + vec3(cos(angle) * radius, 0.0, sin(angle) * radius * 0.8);
  position.y = groundAt(position.xz) + 0.012 + 0.03 * grain.random.w;
  return position;
}

vec3 onTheGround(Grain grain, out float shown) {
  if (grain.random.y < 0.30) return runningSand(grain, shown);
  shown = 0.0;
  return waitingSand(grain);
}

/** Three ropes of sand twisted round a leaning funnel, and debris that circles round its foot. */
vec3 inTheWhirlwind(Grain grain, out vec3 normal, out vec3 heading, out float shown) {
  vec4 random = grain.random;
  vec4 more = grain.more;
  float turn = mod(uTime * 1.25, 6.28318531) + uGathered * 11.0;
  float way = fract(more.y + uTime * 0.05 + uGathered * 0.9);
  float height = WHIRLWIND_HEIGHT * smoothstep(0.02, 0.36, uGathered) * way;
  float relativeHeight = height / WHIRLWIND_HEIGHT;

  float rope = floor(more.x * 3.0);
  float across = fract(more.x * 3.0) * 2.0 - 1.0;
  across *= 0.35 + 0.65 * abs(across);
  float angle = rope * THIRD_OF_TURN + across * 1.02 + height * 1.15 - turn
    + 0.35 * sin(height * 2.1 + rope * 2.0);
  float radius = (0.30 + 1.32 * pow(relativeHeight, 1.45))
    * (0.70 + 0.52 * (1.0 - across * across));
  float stray = step(0.76, random.w);
  radius *= 1.0 + stray * (0.10 + 0.95 * random.z * random.z);
  radius = mix(radius, radius * (0.55 + 0.45 * sqrt(random.x)), 0.5);

  float debris = step(0.87, random.y) * (1.0 - smoothstep(0.45, 0.75, uGathered));
  if (debris > 0.5) {
    angle = more.x * 6.2832 - turn;
    radius = 0.45 + 2.1 * random.x;
    height = 0.05 + 0.55 * more.z * more.z * (1.3 - random.x);
  }
  float lean = 0.34 * relativeHeight * sin(height * 0.75 + uTime * 0.42 + uGathered * 4.0);

  vec3 outwards = vec3(cos(angle), 0.0, sin(angle));
  vec3 position = uGiantPosition
    + vec3(outwards.x * radius + lean, height, outwards.z * radius * 0.86);
  position += flow(position * 1.3 + vec3(0.0, -uTime * 0.7, 0.0)) * (0.045 + 0.10 * stray);

  vec3 sideways = vec3(-outwards.z, 0.0, outwards.x);
  normal = normalize(
    outwards + vec3(0.0, 0.18, 0.0) + sideways * across * 1.25 + (random.xyz - 0.5) * 0.45
  );
  heading = -(sideways + vec3(0.0, 0.12, 0.0));
  shown = mix(smoothstep(0.0, 0.05, way) * (1.0 - smoothstep(0.80, 1.0, way)), 1.0, debris);
  return position;
}

/**
 * Takes the grain from the ground into the whirlwind, behind the village, and packs the whirlwind
 * into the body from the ground up.
 */
void gather(inout Grain grain) {
  float seed = grain.seed;
  vec3 rest = grain.restPosition;
  grain.lifted = smoothstep(seed * 0.15, seed * 0.15 + 0.17, uGathered);
  float patches = 0.5 + 0.5 * sin(rest.x * 2.3 + 2.0 * sin(rest.y * 2.1 + rest.z));
  float delay = grain.height * 0.70 + seed * 0.12 + 0.12 * patches;
  grain.settled = clamp((uGathered * 1.92 - 0.62 - delay) / 0.34, 0.0, 1.0);
  float settled = grain.settled;
  if (settled > 0.9999) return;

  float shownOnGround, shownInWind;
  vec3 windNormal, windHeading;
  vec3 ground = onTheGround(grain, shownOnGround);
  vec3 wind = inTheWhirlwind(grain, windNormal, windHeading, shownInWind);

  // it swirls inwards first and rises after that
  float inwards = smoothstep(0.0, 0.62, grain.lifted);
  float upwards = smoothstep(0.42, 1.0, grain.lifted);
  float swirl = inwards * (1.0 - inwards) * 2.6;
  vec2 fromCenter = mix(ground.xz, wind.xz, inwards) - uGiantPosition.xz;
  fromCenter = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * fromCenter;
  vec3 loose = vec3(
    uGiantPosition.x + fromCenter.x,
    mix(ground.y, wind.y, upwards),
    uGiantPosition.z + fromCenter.y
  );
  loose.y = mix(loose.y, grain.position.y, smoothstep(0.0, 0.60, settled) * 0.85);
  grain.position = mix(loose, grain.position, smoothstep(0.22, 1.0, settled));

  float shown = mix(shownOnGround, shownInWind, smoothstep(0.05, 0.45, grain.lifted));
  grain.size = mix(shown, 1.0, smoothstep(0.10, 0.55, settled));
  grain.solid = smoothstep(0.72, 1.0, settled * settled * (3.0 - 2.0 * settled));
  vec3 looseNormal = mix(vec3(0.25, 0.9, 0.2), windNormal, upwards);
  grain.normal = normalize(mix(looseNormal, grain.bodyNormal, grain.solid) + 1e-4);
  grain.heading = mix(grain.heading, windHeading, inwards);
  grain.grounded = (1.0 - upwards) * (1.0 - smoothstep(0.0, 0.3, settled));
}
