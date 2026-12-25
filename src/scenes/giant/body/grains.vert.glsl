#include <giant_sand>
/** Moves the grain away from its point, so that no two layers lie on top of each other. */
void spread(inout Grain grain) {
  vec3 normal = grain.restNormal;
  vec3 tangent = normalize(cross(normal, vec3(0.31, 0.90, 0.21)) + 1e-4);
  vec3 bitangent = cross(normal, tangent);
  vec2 aside = grain.random.xy - 0.5;
  grain.restPosition += (tangent * aside.x + bitangent * aside.y) * grain.gap * 2.0 * uGrainSize;
}

/** Lets the grain creep downhill over the body. Returns 0 where it starts anew, else 1. */
float creep(inout Grain grain) {
  vec3 downhill = vec3(0.35, -1.0, 0.0);
  downhill -= grain.restNormal * dot(grain.restNormal, downhill);
  float way = fract(uTime * (0.10 + 0.12 * grain.random.z) + grain.random.w);
  grain.restPosition += downhill * (way - 0.5) * 0.17;
  return smoothstep(0.0, 0.16, way) * (1.0 - smoothstep(0.84, 1.0, way));
}

/** The tip of the beard is thinner than the rest, and grains keep falling out of it. */
void crumbleBeard(inout Grain grain) {
  vec4 random = grain.random;
  float tip = beardTip(grain);
  grain.size *= 1.0 - tip * 0.45 * step(0.35, random.x);
  float fallen = fract(uTime * (0.3 + 0.3 * random.y) + random.w);
  grain.position += grain.bodyNormal * tip * (random.z - 0.3) * 0.10
    + vec3(0.05, -0.16, 0.0) * tip * fallen;
}

/** In metres. The size of a packed grain follows from the gap to the next one. */
float radiusOf(Grain grain) {
  vec4 random = grain.random;
  float looseRadius = (0.0032 + 0.0040 * random.x * random.x)
    * (1.0 - 0.35 * smoothstep(0.0, 0.3, grain.torn));
  float packedRadius = grain.gap * 0.185
    * (0.55 + 0.80 * random.z * random.z + 0.25 * random.x);
  return mix(looseRadius, packedRadius, grain.solid);
}

/** A grain smaller than a pixel must cover less, not shine more: some of them are left out. */
bool isLeftOut(Grain grain, float diameter) {
  float coverage = diameter * diameter / (smallestDiameter() * smallestDiameter());
  float share = coverage * uGrainSize * uGrainSize + 0.02;
  return fract(grain.more.w * 7.7 + grain.seed) > share;
}

/** The sand that he is made of. The first layer lies on the ground before he comes. */
void main() {
  Grain grain = readGrain();
  bool isFirstLayer = uLayer < 0.5;
  float shown = 1.0;
  if (!isFirstLayer) {
    spread(grain);
    shown = creep(grain);
  }
  takePose(grain);
  gather(grain);
  erode(grain);
  crumbleBeard(grain);
  if (!isFirstLayer) grain.size *= smoothstep(0.0, 0.09, grain.lifted);

  vec4 view = modelViewMatrix * vec4(grain.position, 1.0);
  float distance;
  vec3 toEye = towardsEye(grain, distance);
  bool isOnFarSide = grain.solid > 0.98 && dot(grain.bodyNormal, toEye) < -0.22;
  if (isOnFarSide) grain.size = 0.0;

  float radius = radiusOf(grain) * shown;
  float diameter = diameterOf(radius * grain.size * sqrt(uGrainSize), view);
  float streak = 0.0;
  if (grain.solid < 0.5) {
    if (isLeftOut(grain, diameter)) grain.size = 0.0;
    // a few long ones show the wind
    if (grain.random.x < 0.045 && grain.size > 0.3) {
      streak = 1.0;
      diameter = (5.0 + 8.0 * grain.random.z) * uCanvasHeight / 720.0;
    }
  }

  vec3 light = colorOfLight(lightOn(grain, toEye));
  drawGrain(grain, view, diameter, streak, vec4(litSand(grain, light, distance), 1.0));
}
