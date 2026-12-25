#include <value_noise_2d>
uniform float uTime, uPower;
uniform vec3 uEye;
/** 0..1, from the first spark to a steady picture */
uniform float uStrike;
/** how far the picture has played */
uniform float uStory;
uniform float uLevel;
/** number of the monitor, 0..3 */
uniform float uIndex;
/** size of the glass in metres */
uniform vec2 uSize;
/** one row per monitor: letters in red, their shade in green */
uniform sampler2D uCaptions;
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;

float fbm(vec2 p) {
  float amplitude = 0.5;
  float sum = 0.0;
  for (int octave = 0; octave < NOISE_OCTAVES; octave++) {
    sum += amplitude * valueNoise2d(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7;
    amplitude *= 0.5;
  }
  return sum;
}

float luma(vec3 color) {
  return dot(color, vec3(0.30, 0.59, 0.11));
}

// @picture

/** The picture as a worn tape plays it. `unsteady` is 1 while the tube is still catching it. */
vec3 playTape(vec2 p, float unsteady) {
  float frame = floor(uTime * 25.0);
  float line = floor(p.y * 150.0);
  p.x += (hash12(vec2(line, frame)) - 0.5) * (0.0022 + 0.05 * unsteady);
  // a torn band sinks slowly through the picture
  float band = fract(p.y + uTime * 0.085 + uIndex * 0.31);
  float torn = 1.0 - smoothstep(0.0, 0.055, abs(band - 0.5));
  p.x += torn * (hash12(vec2(line, frame + 3.0)) - 0.5) * 0.035;
  // the lowest lines are bent where the video heads change over
  float bent = 1.0 - smoothstep(0.0, 0.028, p.y);
  p.x += bent * (0.05 + 0.05 * hash12(vec2(frame, line)));

  vec3 color = picture(p);
  #ifdef COLOR_BLEED
  // tape stores colour less sharply than light, so the colour trails behind
  vec3 trail = picture(p - vec2(0.011, 0.002));
  color = max(mix(color, trail - luma(trail) + luma(color), 0.75), 0.0);
  #endif

  float snow = hash12(vec2(floor(p.x * 230.0) + frame * 7.0, line + frame * 13.0));
  color += (snow - 0.5) * (0.030 + 0.10 * torn) + unsteady * snow * snow * 0.8;
  float dropout = step(0.93, hash12(vec2(floor(p.x * 34.0), line + frame)));
  return color + torn * dropout * 0.45 + bent * snow * 0.35;
}

vec3 addCaption(vec3 color, vec2 p) {
  float level = smoothstep(0.72, 1.0, uStrike);
  color *= 1.0 - CAPTION_SHADE * (1.0 - smoothstep(0.10, 0.26, p.y)) * level;

  p.x += (hash12(vec2(floor(p.y * 110.0), floor(uTime * 25.0))) - 0.5) * 0.0030;
  float rowHeight = 0.90 * uSize.x / uSize.y / 8.0;
  vec2 q = vec2((p.x - 0.5) / 0.90 + 0.5, (p.y - 0.050) / rowHeight);
  // a mask, because texture reads inside an if leave a hairline along its border
  vec2 inside = step(0.0, q) * step(q, vec2(1.0));
  level *= inside.x * inside.y;
  q.y = (3.0 - uIndex + q.y) * 0.25;

  // the three colours of the tube do not quite meet
  vec2 shift = vec2(0.0035, 0.0);
  vec3 letters = vec3(
    texture2D(uCaptions, q + shift).r,
    texture2D(uCaptions, q).r,
    texture2D(uCaptions, q - shift).r
  );
  float shade = texture2D(uCaptions, q + vec2(-0.006, 0.012)).g;
  color *= 1.0 - shade * 0.82 * level;
  float ink = max(letters.r, max(letters.g, letters.b));
  return mix(color, letters * vec3(1.05, 1.05, 1.0), ink * level * 0.96);
}

/** Scan lines as fine as the pixels of the screen can show. `pixel` is the size of one. */
float scanLines(float y, float pixel) {
  const float TURN = 6.28318;
  float detail = clamp(log2(0.30 / pixel), 6.0, 8.0);
  float octave = floor(detail);
  float coarse = 0.5 + 0.5 * cos(TURN * y * exp2(octave));
  float fine = 0.5 + 0.5 * cos(TURN * y * exp2(octave + 1.0));
  float lines = 0.62 + 0.55 * mix(coarse, fine, detail - octave);
  return mix(1.0, lines, 1.0 - smoothstep(0.24, 0.42, pixel * exp2(octave)));
}

/** The tube strikes: a line grows from the middle, opens, and the picture rolls until it holds. */
vec3 litTube(vec2 p, float pixel) {
  float line = smoothstep(0.0, 0.14, uStrike);
  float open = smoothstep(0.16, 0.52, uStrike);
  open *= open;
  float height = mix(0.0065, 1.0, open);
  float y = (p.y - 0.5) / height;
  float lit = (1.0 - smoothstep(0.5 - min(0.25, pixel * 1.5 / height), 0.5, abs(y)))
    * (1.0 - smoothstep(0.5 * line - 0.02, 0.5 * line + 0.002, abs(p.x - 0.5)));

  float unsteady = 1.0 - smoothstep(0.45, 1.0, uStrike);
  vec2 q = vec2(p.x, y + 0.5);
  if (unsteady >= 0.001) q.y = fract(q.y + unsteady * 1.7);

  vec3 color = addCaption(playTape(q, unsteady), p);
  color *= scanLines(q.y, pixel) * (0.96 + 0.04 * sin(uTime * 47.0));
  float refresh = abs(fract(q.y - uTime * 0.31) - 0.5) * 2.0;
  color *= 1.0 - 0.10 * smoothstep(0.5, 1.0, refresh);

  float whiteHeat = mix(6.0, 0.0, smoothstep(0.10, 0.62, uStrike));
  color = (color * mix(0.6, 1.0, open) + vec3(0.55, 0.75, 0.85) * whiteHeat * 0.35) * lit;
  float spill = exp(-abs(p.y - 0.5) * 22.0) * (1.0 - open) * line;
  return color + vec3(0.35, 0.55, 0.65) * spill * 0.6;
}

/** The classroom window opposite, mirrored in the glass. */
float mirroredWindow(vec3 mirrored) {
  vec3 hit = vPosition + mirrored * (2.2 - vPosition.z) / max(mirrored.z, 0.05);
  vec2 pane = abs((hit.xy - vec2(-3.6, 3.1)) / vec2(1.25, 1.9));
  float frame = (1.0 - smoothstep(0.90, 1.0, pane.x)) * (1.0 - smoothstep(0.93, 1.0, pane.y));
  float bars = smoothstep(0.03, 0.09, pane.x) * smoothstep(0.02, 0.06, abs(pane.y - 0.38));
  return frame * bars * step(0.05, mirrored.z);
}

/** What the glass itself shows, also when the tube is dark: reflections and dust. */
vec3 glass() {
  const vec3 STUDIO_LAMP = vec3(3.75, 2.75, -2.75);
  vec3 normal = normalize(vNormal);
  vec3 toEye = normalize(uEye - vPosition);
  vec3 mirrored = reflect(-toEye, normal);
  float grazing = 1.0 - clamp(dot(normal, toEye), 0.0, 1.0);
  float fresnel = 0.045 + 0.955 * pow(grazing, 5.0);
  float lamp = clamp(dot(mirrored, normalize(STUDIO_LAMP - vPosition)), 0.0, 1.0);

  vec3 color = vec3(0.0040, 0.0060, 0.0062);
  color += vec3(0.42, 0.62, 0.85) * mirroredWindow(mirrored) * fresnel * 1.5;
  color += vec3(0.7, 0.95, 1.0) * (pow(lamp, 900.0) * 1.6 + pow(lamp, 40.0) * 0.05) * fresnel * 8.0;

  vec2 fromCenter = abs(vUv - 0.5);
  float dust = fbm(vUv * uSize * vec2(9.0, 30.0) + uIndex * 7.0);
  float nearEdge = smoothstep(0.30, 0.5, max(fromCenter.x, fromCenter.y));
  return color + vec3(0.0032, 0.0044, 0.0048) * dust * (0.6 + 2.2 * nearEdge + 1.2 * vUv.y);
}

float roundedCorners(vec2 fromCenter) {
  const float RADIUS = 0.055;
  vec2 corner = abs(fromCenter) - 0.5 + RADIUS;
  float outside = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - RADIUS;
  return 1.0 - smoothstep(-0.012, 0.004, outside);
}

void main() {
  vec2 fromCenter = vUv - 0.5;
  float radiusSquared = dot(fromCenter, fromCenter);
  float pixel = max(fwidth(vUv.y), 1e-4);
  vec3 color = glass() * uPower;
  if (uStrike > 0.001) {
    vec2 bulged = vUv + fromCenter * radiusSquared * 0.10;
    color += litTube(bulged, pixel) * (1.0 - radiusSquared * 0.85) * uLevel;
  }
  gl_FragColor = vec4(color * roundedCorners(fromCenter), 1.0);
}
