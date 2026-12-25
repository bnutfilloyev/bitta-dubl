// follows room-light.glsl, which brings uDarkness

/** strokes of the sponge from xy to zw, in pixels of the painting */
uniform vec4 uSmears[SMEARS];
uniform float uSmearRadius[SMEARS];
/** 0..1, how far each of them has been wiped */
uniform float uWiped[SMEARS];

/** 0 = green board, 1 = chalk */
float chalkIn(vec3 color) {
  return smoothstep(0.40, 0.72, color.r / max(color.g, 1e-3));
}

vec3 blurred(sampler2D painting, vec2 uv, float level) {
  vec3 texel = textureLod(painting, uv, level).rgb;
  return texel * texel;
}

/** 0..1, how much of the painting is gone at a pixel. */
float wipedAt(vec2 pixel) {
  float raggedness = 16.0 * (valueNoise(vec3(pixel * 0.045, 2.0)) - 0.5);
  float wiped = 0.0;
  for (int i = 0; i < SMEARS; i++) {
    vec2 start = uSmears[i].xy;
    vec2 way = uSmears[i].zw - start;
    float along = clamp(dot(pixel - start, way) / max(dot(way, way), 1.0), 0.0, 1.0);
    float off = length(pixel - start - way * along) + raggedness;
    float edge = uSmearRadius[i];
    wiped = max(wiped, uWiped[i] * (1.0 - smoothstep(edge - 11.0, edge + 3.0, off)));
  }
  return wiped;
}

const int SAMPLES_PER_RING = 8;

/** The green around a pixel without the chalk on it: samples on three rings. */
vec3 bareBoard(sampler2D painting, vec2 uv) {
  vec3 sum = vec3(0.0);
  float weights = 1e-4;
  for (int i = 0; i < 3 * SAMPLES_PER_RING; i++) {
    int ring = i / SAMPLES_PER_RING;
    float radius = ring == 0 ? 15.0 : ring == 1 ? 38.0 : 76.0;
    float angle = float(i) * PI2 / float(SAMPLES_PER_RING) + float(ring) * 0.4;
    vec2 offset = vec2(cos(angle), sin(angle)) * radius / PAINTING_SIZE;
    vec3 color = blurred(painting, uv + offset, 1.5);
    float weight = pow(max(1.0 - chalkIn(color), 0.0), 3.0);
    sum += color * weight;
    weights += weight;
  }
  return sum / weights;
}

/** What the sponge leaves behind: a streaky haze of chalk and a trace of the lines. */
vec3 smudge(sampler2D painting, vec2 uv, vec2 pixel, vec3 chalk) {
  vec3 board = bareBoard(painting, uv);
  vec3 haze = max(blurred(painting, uv, 4.6) - board, 0.0);
  vec3 trace = max(chalk - board, 0.0) * 0.07;
  vec2 alongSponge = vec2(pixel.x * 0.035 + pixel.y * 0.02, pixel.y * 0.16 - pixel.x * 0.05);
  float streaks = valueNoise(vec3(alongSponge, 4.0)) * 0.6
    + valueNoise(vec3(pixel * 0.25, 8.0)) * 0.4;
  return board * (0.92 + 0.30 * streaks) * (1.0 - 0.30 * uDarkness)
    + (haze * (0.10 + 0.22 * streaks) + trace) * (1.0 - 0.7 * uDarkness);
}

/** While its drawings fly, the painting sleeps: the chalk fades almost into the green. */
vec3 asleep(sampler2D painting, vec2 uv, vec3 chalk) {
  vec3 around = blurred(painting, uv, 6.0);
  vec3 green = vec3(min(around.r, around.g * 0.34), around.g * 0.72, around.b * 0.72);
  return mix(chalk, mix(green, chalk, 0.10), uDarkness * chalkIn(chalk));
}

/** `chalk` is the colour of the painting at `uv`. */
vec3 wipeBoard(sampler2D painting, vec2 uv, vec3 chalk) {
  // the texture has a thin margin
  vec2 pixel = (uv - 0.002) / 0.996 * PAINTING_SIZE;
  float wiped = wipedAt(pixel);
  if (wiped > 0.002) chalk = mix(chalk, smudge(painting, uv, pixel, chalk), wiped);
  if (uDarkness > 0.002) chalk = asleep(painting, uv, chalk);
  return chalk;
}
