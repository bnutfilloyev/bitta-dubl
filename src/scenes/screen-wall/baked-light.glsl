/** The texture stores sqrt(light / range), so dark tones keep detail. */
uniform sampler2D uBakedLight;
uniform float uBakedRange;

vec3 bakedLight(vec2 uv) {
  vec3 texel = texture2D(uBakedLight, uv).rgb;
  return texel * texel * uBakedRange;
}
