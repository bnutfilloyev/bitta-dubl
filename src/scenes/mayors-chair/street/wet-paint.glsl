#include <value_noise_2d>
uniform mat4 uWorldToSet;
uniform float uTime, uWaveRadius;
/** where the star hits, in set space */
uniform vec3 uImpact;
/** 0..1, how green the set is where the wave has passed */
uniform float uPainted;
/** brightness of the burning edge */
uniform float uBurn;
/** how much of the paint and of the burning edge this surface takes */
uniform float uPaintShare, uBurnShare;

/** The noise that frays the edge holds it back by about this much, in metres. */
const float EDGE_NOISE = 0.55;

struct Paint {
  /** how far the paint has come past a point, in metres. Below 0 it has not arrived. */
  float depth;
  bool isOnWall;
  /** random, 0..1. Every stroke on a wall has its own. */
  float shade;
};

vec3 positionInSet() {
  return (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
}

/** On the ground the paint spreads in a ragged ring. */
Paint paintOnGround(float behindWave) {
  // the noise only shows at the edge, far behind it the average will do
  float ragged = behindWave < 2.0 ? fbm(vPositionWorld * 1.8) * 1.1 : 0.5;
  return Paint(behindWave - ragged, false, 0.5);
}

/** On a wall it climbs in the strokes of a roller, one beside the other. */
Paint paintOnWall(vec3 point, vec3 normal) {
  const float ROLLER_WIDTH = 0.235;
  float along = abs(normal.x) > 0.72 ? point.z : point.x;
  float stroke = floor(along / ROLLER_WIDTH);
  float shade = hash13(vec3(stroke, 9.0, 1.0));
  float late = 0.1 + hash13(vec3(stroke, 3.0, 7.0)) * 1.3;
  float atFoot = uWaveRadius + EDGE_NOISE - length(point.xz - uImpact.xz) - late;
  float depth = atFoot * 1.35 - min(point.y, 3.0) * (0.85 + 0.5 * shade);
  if (abs(depth) < 1.0) {
    depth -= (valueNoise2d(vec2(along * 24.0, point.y * 2.0 + stroke * 7.0)) - 0.5) * 0.22;
  }
  return Paint(depth, true, shade);
}

Paint paintAt(vec3 point, vec3 normal, float behindWave) {
  bool isWall = abs(normal.y) < 0.675;
  if (isWall) return paintOnWall(point, normal);
  return paintOnGround(behindWave);
}

/** The edge of the paint burns, and what it has just covered glows for a while. */
vec3 burningEdge(Paint paint, float brightness) {
  float level = uBurn * uBurnShare;
  float depth = paint.depth;
  if (level <= 0.002 || depth <= -0.4 || depth >= 3.5) return vec3(0.0);

  // the small number is what is left of the glow where it ends
  float afterglow = smoothstep(0.0, 0.06, depth) * (exp(-max(depth, 0.0) * 1.3) - 0.0105);
  vec3 fire = afterglow * vec3(0.16, 0.95, 0.10) * (brightness * 1.2 + 0.014);
  if (depth < 1.7) {
    vec3 halo = vec3(0.10, 1.0, 0.09) * exp(-abs(depth) * (depth > 0.0 ? 4.2 : 11.0));
    vec3 line = vec3(0.42, 1.5, 0.16) * exp(-abs(depth - 0.02) * (paint.isOnWall ? 22.0 : 28.0));
    float flames = 0.35 + 1.3 * valueNoise(vPositionWorld * 13.0 + vec3(0.0, uTime * 1.7, 0.0));
    fire += (halo * (0.075 + 0.6 * brightness) + line * 1.05) * flames;
  }
  return fire * level;
}

/** `facing` is the normal in world space. */
vec3 wetPaint(vec3 light, vec3 facing) {
  float amount = uPainted * uPaintShare;
  vec3 point = positionInSet();
  float behindWave = uWaveRadius + EDGE_NOISE - length(point - uImpact);
  if (amount <= 0.001 || behindWave <= -0.05) return light;

  Paint paint = paintAt(point, mat3(uWorldToSet) * facing, behindWave);

  // shadows stay cold, light turns yellow-green
  float brightness = dot(light, vec3(0.3, 0.6, 0.1));
  float clouds = sin(point.x * 1.9 + sin(point.y * 2.3 + point.z) * 1.3)
    * sin(point.z * 1.7 + point.y * 1.1 + 2.0);
  float warmth = smoothstep(0.02, 0.26, brightness) * 0.8
    + 0.28 * clouds + 0.22 * (paint.shade - 0.5);
  vec3 color = mix(vec3(0.020, 0.78, 0.36), vec3(0.34, 1.10, 0.13), clamp(warmth, 0.0, 1.0));

  light = mix(light, color * brightness * 1.12, smoothstep(0.0, 0.05, paint.depth) * amount);
  return light + burningEdge(paint, brightness);
}
