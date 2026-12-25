#include <laboratory_vapour_march>
/** The light comes from the upper left, in front. */
const vec3 TOWARDS_LIGHT = vec3(-0.17, 0.25, 0.15);

uniform vec3 uHeart;
uniform float uSize, uGathered, uBeat, uBlush, uBurst;

/** A heart around zero, about one unit in size. Below zero is inside. */
float heartField(vec3 p) {
  float cubed = (p.x * p.x + 0.1125 * p.z * p.z) * p.y * p.y * p.y;
  float cubeRoot = sign(cubed) * pow(abs(cubed) + 1e-6, 0.33333);
  return dot(p, p * vec3(1.0, 1.0, 2.25)) - 1.0 - cubeRoot;
}

/** Clouds that turn slowly and wind around the heart. They unwind when it bursts. */
vec2 cloudsAt(vec3 p) {
  float whole = 1.0 - uBurst;
  float angle = uTime * 0.22 + p.y * 5.0 * whole * whole * whole;
  float c = cos(angle);
  float s = sin(angle);
  p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c);
  vec2 large = texture(uNoise, p * vec3(2.6, 2.1, 2.6) + vec3(0.0, -uTime * 0.07, 0.0)).rg;
  vec3 fineOffset = vec3(large.y * 0.4, -uTime * 0.15, 0.0);
  float fine = texture(uNoise, p * (7.2 - 3.4 * uBurst) + fineOffset).g;
  return vec2(large.x * 0.58 + fine * 0.42, large.y);
}

void vapourAt(vec3 point, out float extinction, out vec3 light) {
  extinction = 0.0;
  light = vec3(0.0);
  vec3 p = point - uHeart;
  vec3 inHeart = p / uSize;
  float distance2 = dot(inHeart, inHeart);
  if (distance2 > 2.7) return;
  float smoothField = heartField(inHeart);
  if (smoothField > 0.95) return;

  // the clouds eat into the outline, less so when the heart has gathered
  vec2 clouds = cloudsAt(p);
  float cloud = clouds.x;
  float ragged = (cloud - 0.5) * (1.75 - 1.02 * uGathered + uBurst * 3.6);
  float field = smoothField + ragged;
  float hollow = smoothstep(0.30, 1.05, distance2 + (cloud - 0.5) * 1.4);
  float density = (1.0 - smoothstep(-0.17, 0.05, field)) * uGathered * (1.0 - 0.35 * uBurst)
    * awayFromWalls(point) * mix(1.0, hollow, uBurst);
  if (density < 0.004) return;

  float lit = heartField(inHeart + TOWARDS_LIGHT) - smoothField;
  lit = clamp(0.42 + lit * 1.05, 0.0, 1.0);
  float core = exp(-distance2 * 1.9);
  float veins = smoothstep(0.72, 0.97, 1.0 - abs(clouds.y - 0.5) * 3.0) * (0.35 + core);
  float skin = exp(-(field + 0.03) * (field + 0.03) * 60.0);
  float blush = uBlush * 1.62 - (1.0 + smoothField) * 0.72 - cloud * 0.42;
  blush = smoothstep(0.0, 0.6, blush) * (1.0 - uPink);

  vec3 inner = mix(vec3(0.30, 1.0, 0.10), vec3(1.0, 0.16, 0.34), uPink);
  inner = mix(inner, vec3(1.15, 0.045, 0.30), blush);
  light = mix(uPotionColor, vec3(0.9, 0.03, 0.25), blush * 0.8)
    * (0.020 + 0.62 * lit * lit * (0.35 + cloud));
  light += uSparkleColor * skin * lit * 0.42;
  light += inner * (core * (0.30 + 0.95 * uBeat) + veins * (0.75 + 1.7 * uBeat));
  light *= 1.0 + uBurst * 0.8;
  extinction = density * (15.0 + 16.0 * cloud);
}
