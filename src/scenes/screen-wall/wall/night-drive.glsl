/** Point on the wall out of which the street runs, in metres. */
uniform vec2 uVanishingPoint;
/** How far the street has come. */
uniform float uTravel;
uniform int uStreetLayers;

/**
 * Limits for the slope of a line out of the vanishing point: under the first it runs over the
 * road, above the second along the street lamps.
 */
const float ROAD_BELOW = -0.12;
const float LAMPS_ABOVE = 0.45;

vec3 streakColor(float slope, bool isRight, float kind, float warmth) {
  if (slope < ROAD_BELOW) {
    return isRight
      ? vec3(1.0, 0.035, 0.018)
      : mix(vec3(1.0, 0.60, 0.22), vec3(1.0, 0.90, 0.72), warmth);
  }
  if (slope > LAMPS_ABOVE) return vec3(1.0, 0.50, 0.13);
  if (kind > 0.90) return vec3(1.0, 0.16, 0.05);
  return kind > 0.76 ? vec3(0.30, 0.55, 1.0) : vec3(1.0, 0.66, 0.30);
}

/** Lamps of one distance class, drawn out into lines by the speed. */
vec3 streaks(vec2 fromCenter, float radius, float layer) {
  float slope = fromCenter.y / radius;
  float turn = atan(fromCenter.y, fromCenter.x) * 0.1591549 + 0.5;
  float place = turn * (38.0 + layer * 27.0) + layer * 0.31;
  float line = floor(place);
  float across = fract(place) - 0.5;
  float size = hash13(vec3(line, layer, 3.0));
  float speed = hash13(vec3(line, layer, 9.0));
  float warmth = hash13(vec3(line, layer, 17.0));

  // a lamp 1.6 to 4.8 m beside the axis of the street shows at this radius when it is this far away
  float depth = (1.6 + 3.2 * size) / radius;
  float along = depth * (0.42 + 0.30 * speed) - uTravel * (0.20 + 0.16 * warmth) + speed * 9.0;
  float kind = hash13(vec3(floor(along), line, layer + 4.0));
  float part = fract(along);
  float rarity = slope < ROAD_BELOW ? 0.46 : slope > LAMPS_ABOVE ? 0.62 : 0.60;
  float isLit = step(rarity, kind) * smoothstep(0.0, 0.30, part)
    * (1.0 - smoothstep(0.45, 1.0, part));

  float width = across * (3.4 + 8.0 * speed) * (1.0 + radius * 0.20);
  float glow = exp(-width * width);
  float core = glow * glow * glow * glow;
  vec3 color = streakColor(slope, fromCenter.x > 0.0, kind, warmth) * glow
    + vec3(1.0, 0.85, 0.66) * core * 0.22;
  return color * isLit * (0.5 + 2.1 * size * size) * smoothstep(0.10, 1.1, radius)
    * (1.0 - 0.2 * layer);
}

/** Lit windows of the houses at both sides. */
vec3 windows(vec2 fromCenter) {
  float side = abs(fromCenter.x);
  float depth = 3.0 / (side + 0.12);
  float height = fromCenter.y * depth;
  if (height <= 0.25 || side <= 0.5) return vec3(0.0);
  vec2 place = vec2(depth * 7.0 - uTravel * 1.5, height * 4.2);
  vec2 fromMiddle = abs(fract(place) - 0.5);
  float random = hash13(vec3(floor(place), step(0.0, fromCenter.x) * 7.0));
  vec3 color = mix(vec3(1.0, 0.62, 0.28), vec3(0.45, 0.62, 1.0), step(0.9, random));
  vec2 inside = 1.0 - smoothstep(vec2(0.16, 0.20), vec2(0.48, 0.36), fromMiddle);
  return color * step(0.70, random) * inside.x * inside.y * 0.34
    * smoothstep(0.5, 2.2, side) * (1.0 - smoothstep(3.0, 7.0, height));
}

/** A street at night, driven through at speed. `onWall` is in metres, `lod` tells how far away. */
vec3 nightDrive(vec2 onWall, float lod) {
  vec2 fromCenter = onWall - uVanishingPoint;
  float radius = length(fromCenter) + 0.03;
  vec3 color = vec3(0.0012, 0.002, 0.006)
    + vec3(0.15, 0.058, 0.016) * exp(-radius * 1.15)
    + vec3(0.024, 0.010, 0.003) * exp(-abs(fromCenter.y) * 2.6);
  color += streaks(fromCenter, radius, 0.0);
  // a reflection is too blurred to show more than the first layer
  if (lod > 1.9) return color * 1.9;
  for (int layer = 1; layer < uStreetLayers; layer++) {
    color += streaks(fromCenter, radius, float(layer));
  }
  return color + windows(fromCenter);
}
