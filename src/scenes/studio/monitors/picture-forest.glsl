// Somebody walks through a foggy forest with a flashlight. uStory carries the walk along.
// All places are in heights of the picture, from its middle.

struct Walker {
  vec2 feet;
  vec2 torch;
  vec2 aim;
  /** 1 = the flashlight shines into the camera */
  float facing;
  /** clock of the walk */
  float time;
};

Walker walkerNow() {
  float time = uTime * 0.33 + uStory * 3.2;
  float turn = sin(time * 1.27 + 0.6);
  float angle = 1.15 * turn + 0.30 * sin(time * 2.9);
  Walker walker;
  walker.time = time;
  walker.feet = vec2(0.30 * sin(time * 0.37) + 0.04 * sin(time * 1.1),
    -0.145 + 0.006 * sin(time * 4.2));
  walker.torch = walker.feet + vec2(0.032 * turn, 0.098);
  walker.aim = normalize(vec2(sin(angle) * 1.3 + 0.02, 0.10 + 0.24 * sin(time * 0.9)));
  walker.facing = pow(clamp(1.0 - abs(angle) * 0.62, 0.0, 1.0), 2.0);
  return walker;
}

/** A row of tree trunks. The smaller the density, the nearer they stand. */
float trunks(vec2 p, float density, float seed) {
  float x = p.x * density + 0.10 * valueNoise2d(vec2(p.y * 4.0 + seed, seed)) + seed * 7.3;
  float tree = floor(x);
  float width = 0.10 + 0.16 * hash12(vec2(tree, seed));
  width *= 1.0 + 0.35 * (1.0 - smoothstep(-0.30, -0.05, p.y));
  float offset = (hash12(vec2(tree, seed + 4.0)) - 0.5) * 0.5;
  float trunk = 1.0 - smoothstep(width * 0.72, width, abs(fract(x) - 0.5 - offset));
  return trunk * step(0.34, hash12(vec2(tree, seed + 9.0)));
}

float middleTrunks(vec2 p, float sway) {
  return trunks(p - vec2(sway * 0.6, 0.0), 4.2, 8.0);
}

/** The cone of the flashlight, with streaks where branches cut into it. */
float torchCone(vec2 fromTorch, float range, Walker walker) {
  float cosine = dot(fromTorch / range, walker.aim);
  float cone = smoothstep(mix(0.945, 0.55, walker.facing), 1.0, cosine);
  float streaks = valueNoise2d(vec2(atan(fromTorch.y, fromTorch.x) * 13.0, walker.time * 1.7));
  cone *= mix(1.0, 0.55 + 0.9 * streaks, 0.55 * (1.0 - walker.facing));
  return cone * exp(-range * 1.55) * smoothstep(0.0, 0.03, range);
}

/** How much of the light a trunk between the flashlight and this point takes away. */
float trunkShadow(vec2 p, float range, float sway, Walker walker) {
  float shadow = 0.0;
  for (int i = 1; i < 5; i++) {
    float share = float(i) * 0.2;
    float trunk = middleTrunks(mix(walker.torch, p, share), sway);
    shadow = max(shadow, trunk * smoothstep(0.03, 0.12, range * share));
  }
  return shadow;
}

/** Distance to the outline of the walker. */
float walkerOutline(vec2 p, Walker walker) {
  vec2 q = (p - walker.feet) * 0.70;
  float body = length(vec2(q.x, q.y - clamp(q.y, 0.032, 0.086)))
    - mix(0.0195, 0.0140, smoothstep(0.025, 0.088, q.y));
  float head = length((q - vec2(0.0015, 0.1085)) * vec2(1.1, 0.92)) - 0.0112;
  float stride = 0.0065 * (1.0 + sin(walker.time * 4.2));
  float legs = length(vec2(abs(q.x) - stride, q.y - clamp(q.y, -0.004, 0.04))) - 0.0068;
  return min(min(body, head), legs);
}

vec3 picture(vec2 p) {
  vec2 q = vec2((p.x - 0.5) * uSize.x / uSize.y, p.y - 0.5);
  Walker walker = walkerNow();
  // the camera drifts sideways: near trees move more than far ones
  float sway = 0.22 * sin(walker.time * 0.21);
  vec2 fromTorch = q - walker.torch;
  float range = length(fromTorch) + 1e-4;
  float light = torchCone(fromTorch, range, walker);
  float fog = fbm(q * vec2(2.2, 3.4) + vec2(uTime * 0.10, -uTime * 0.03)) * 0.75
    + fbm(q * 6.0 + vec2(-uTime * 0.16, uTime * 0.05)) * 0.4;
  float ground = 1.0 - smoothstep(-0.24, -0.13, q.y + 0.035 * fbm(q * vec2(6.0, 1.0)));

  vec3 color = vec3(0.030, 0.050, 0.060) * (0.30 + 1.35 * fog)
    * (1.0 + 0.9 * (1.0 - smoothstep(-0.2, 0.45, q.y))) * (1.0 - 0.62 * ground);
  color *= 1.0 - 0.42 * trunks(q - vec2(sway * 0.3, 0.0), 8.5, 3.0);
  color += vec3(1.05, 1.0, 0.80) * light * (0.25 + 1.5 * fog) * 1.55
    * (1.0 - 0.88 * trunkShadow(q, range, sway, walker));

  float bark = 0.35 + 0.8 * valueNoise2d(q * vec2(60.0, 9.0));
  vec3 trunkColor = color * 0.16 + vec3(0.95, 0.88, 0.68) * light * bark * 0.9;
  color = mix(color, trunkColor, middleTrunks(q, sway) * 0.94);
  color += vec3(0.55, 0.55, 0.42) * ground * (exp(-range * 4.5) * 0.30 + light * 0.55);

  // the glow goes behind the walker, the lamp itself in front
  vec3 lamp = vec3(1.4, 1.35, 1.05);
  color += lamp * exp(-range * 7.0) * (0.26 + walker.facing * 1.1) * (0.4 + fog);
  float shape = 1.0 - smoothstep(-0.0035, 0.0065, walkerOutline(q, walker));
  color = mix(color, vec3(0.004, 0.006, 0.007), shape * 0.96);
  color += lamp * exp(-range * range * 2600.0) * (1.4 + walker.facing * 3.0);

  float nearTrunks = trunks(q - vec2(sway * 1.9, 0.0), 1.55, 14.0);
  return color * (1.0 - 0.95 * nearTrunks * smoothstep(-0.6, -0.3, q.y + 0.2));
}
