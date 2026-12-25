uniform vec3 uEye;
/** 0..1, which of the two shadows in aLight holds */
uniform float uLeaning;
/** 0..1, light in his eyes */
uniform float uEyeGlow;
uniform float uPower;

const vec3 TO_KEY_LAMP = normalize(vec3(0.797, 0.498, 0.339));

/** Direction from the grain to the camera. `distance` is in metres. */
vec3 towardsEye(Grain grain, out float distance) {
  vec3 toEye = uEye - grain.position;
  distance = max(length(toEye), 0.05);
  return toEye / distance;
}

/** How much of each light a grain gets, 0..1. */
struct Light {
  /** the lamp at the right */
  float key;
  /** the yellow-green sky behind him, along his edges */
  float rim;
  /** the red heart of the storm, along the edges at the left */
  float fire;
  float fill;
  /** thrown back by the bright ground */
  float bounce;
  /** how open the place is, 0 = deep in a fold */
  float open;
};

Light lightOn(Grain grain, vec3 toEye) {
  vec3 normal = grain.normal;
  float shadow = mix(1.0, mix(aLight.y, aLight.z, uLeaning), grain.solid);
  float key = max(dot(normal, TO_KEY_LAMP), 0.0) * shadow;
  float edge = pow(clamp(1.0 - abs(dot(normal, toEye)), 0.0, 1.0), 2.2);
  Light light;
  light.key = key * (0.55 + 0.45 * key);
  light.rim = edge * clamp(dot(normal, vec3(0.42, 0.42, -0.80)) + 0.35, 0.0, 1.0);
  light.fire = edge * smoothstep(0.30, 0.95, dot(normal, vec3(-0.86, -0.02, -0.51)));
  light.fill = clamp(dot(normal, vec3(-0.62, 0.25, 0.74)) * 0.5 + 0.5, 0.0, 1.0);
  light.bounce = clamp(-normal.y * 0.6 + 0.4, 0.0, 1.0) * exp(-max(grain.position.y, 0.0) * 0.8);
  light.open = mix(0.80, aLight.x, grain.solid);
  return light;
}

vec3 colorOfLight(Light light) {
  vec3 color = vec3(3.85, 2.62, 0.80) * light.key
    + vec3(0.80, 0.68, 0.15) * light.rim * (0.35 + 0.65 * light.open)
    + vec3(1.55, 0.46, 0.045) * light.fire * (0.35 + 0.65 * light.open)
    + vec3(0.105, 0.082, 0.022) * light.fill * light.fill * light.open
    + vec3(0.34, 0.20, 0.045) * light.bounce * light.open;
  return color * (0.18 + 0.82 * light.open * light.open);
}

vec3 colorOfSand(Grain grain) {
  float tone = aSkin.w / 255.0;
  float lightness = clamp(tone * 1.5 - 0.25 + (grain.random.x - 0.5) * 0.45, 0.0, 1.0);
  vec3 color = mix(vec3(0.50, 0.300, 0.045), vec3(0.86, 0.600, 0.125), lightness);
  float isDark = step(0.88, grain.random.w) * 0.65 * grain.solid;
  float isPale = step(0.965, grain.more.w);
  color = mix(color, vec3(0.20, 0.12, 0.035), isDark);
  return mix(color, vec3(0.95, 0.82, 0.50), isPale);
}

/** The eyes burn, the sockets round them get darker. */
vec3 withEyes(vec3 color, float solid) {
  float eye = max(aNormal.w, 0.0);
  float ember = smoothstep(0.42, 0.72, eye);
  float socket = smoothstep(0.0, 0.12, eye) * (1.0 - ember);
  color *= 1.0 - socket * solid * (0.45 + 0.47 * uEyeGlow);
  vec3 fire = vec3(3.1, 1.02, 0.075) * uEyeGlow * (0.7 + 0.9 * ember);
  return mix(color, fire, ember * uEyeGlow * solid);
}

/** Colour of a grain in the given light, seen from `distance` metres. */
vec3 litSand(Grain grain, vec3 light, float distance) {
  vec3 position = grain.position;
  vec3 sand = colorOfSand(grain);
  float loose = 1.0 - grain.solid;
  vec3 color = sand * (light + vec3(0.20, 0.125, 0.030) * loose);

  // loose sand is lit as a cloud, not grain by grain
  float pool = 0.06 + 0.94 * (1.0 - smoothstep(2.4, 6.6, abs(position.x - 0.2)))
    * (1.0 - smoothstep(-4.2, -1.5, position.z));
  vec2 uv = cloudUv(position);
  float cloud = texture2D(uNoise, uv).r;
  float cloudTowardsLamp = texture2D(uNoise, uv + vec2(0.035, 0.045)).r;
  float relief = (cloud - cloudTowardsLamp) * 2.4 + 0.25 * (cloud - 0.5);
  float plumeLight = clamp(0.40 + relief, 0.12, 0.80);
  float inPlume = smoothstep(0.0, 0.25, grain.torn);
  float cloudLight = mix(0.35 + 1.05 * cloud, plumeLight, inPlume) * mix(1.0, pool, 0.85);
  color *= mix(1.0, cloudLight, loose);
  color *= mix(vec3(1.0), vec3(0.95, 0.72, 0.55), inPlume * (1.0 - plumeLight));
  color = mix(color, sand * vec3(1.35, 0.93, 0.32) * pool, grain.grounded);

  return haze(withEyes(color, grain.solid), distance) * uPower;
}
