#include <clockwork_measures>

/** world position in xyz, brightness in w */
uniform vec4 uLanterns[LANTERNS];
/** middle of the dial in world space */
uniform vec3 uDialCenter;
/** how far the gold has come from the dial, in metres */
uniform float uGoldRadius;
uniform float uDusk;

/** The colour of a surface without its brightness. */
vec3 hueOf(vec3 light) {
  return light / (max(light.r, max(light.g, light.b)) + 0.04);
}

/** Grain of the material: how a texel compares with the blurred texture around it. */
float grainOf(vec3 texel, vec3 around) {
  float ratio = dot(texel * texel, vec3(1.0)) / (dot(around * around, vec3(1.0)) + 0.0015);
  return clamp(ratio, 0.35, 1.7);
}

vec3 addLanterns(vec3 light, vec3 hue, float grain, vec3 facing) {
  for (int i = 0; i < LANTERNS; i++) {
    float brightness = uLanterns[i].w;
    if (brightness <= 0.002) continue;
    vec3 toLantern = uLanterns[i].xyz - vPositionWorld;
    float distanceSquared = dot(toLantern, toLantern);
    // a strong pool of light around the lantern and a weak one that fills the gallery
    float near = brightness
      / (1.0 + distanceSquared * distanceSquared * 0.55 + distanceSquared * 1.1);
    float wide = brightness * 0.085 / (1.0 + distanceSquared * 0.16);
    float lambert = 0.22 + 0.78 * max(dot(facing, toLantern / sqrt(distanceSquared + 0.0004)), 0.0);
    light += vec3(1.0, 0.46, 0.13) * lambert
      * (near * (hue * 0.13 * grain + light * 0.8) + wide * (hue * 0.30 * grain + light * 0.5));
  }
  return light;
}

/** The last light: a front of gold runs from the dial through the room. */
vec3 turnToGold(vec3 light, vec3 facing) {
  if (uGoldRadius <= 0.01) return light;
  float luma = dot(light, vec3(0.26, 0.60, 0.14));
  vec3 toDial = uDialCenter - vPositionWorld;
  float distanceToDial = length(toDial);
  float front = distanceToDial + (valueNoise(vPositionWorld * 1.15) - 0.5) * 2.2;
  float passed = 1.0 - smoothstep(uGoldRadius - 2.4, uGoldRadius, front);

  float reach = (1.0 - smoothstep(2.0, 8.6, distanceToDial))
    * (0.50 + 0.50 * max(dot(facing, toDial / max(distanceToDial, 0.01)), 0.0));
  float bright = smoothstep(0.10, 0.42, luma) * (1.0 - smoothstep(9.0, 16.0, distanceToDial));
  reach = max(reach, 0.85 * bright);

  // blue light and snow take the colour of the gold, wood and brass only get warmer
  float cold = smoothstep(-0.10, 0.30, (light.b - light.r) / (luma + 0.015));
  float snow = smoothstep(0.4, 0.8, vNormalWorld.y)
    * (1.0 - smoothstep(0.4, 1.1, (light.r - light.b) / (luma + 0.015)));
  vec3 gold = mix(light * vec3(1.30, 1.0, 0.62), luma * vec3(2.2, 1.20, 0.27), max(cold, snow))
    * (1.0 + 1.1 * (1.0 - smoothstep(2.4, 7.0, distanceToDial)));
  vec3 shade = light * vec3(0.62, 0.80, 0.90);

  float glint = exp(-abs(front - uGoldRadius + 1.2) * 1.6) * 0.9;
  return mix(light, mix(shade, gold, reach), passed) + vec3(1.0, 0.55, 0.18) * luma * glint;
}
