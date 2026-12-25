#include <value_noise_2d>

uniform vec3 uLift, uGain;
uniform float uSaturation, uContrast, uGrain, uVignette, uFlicker, uSeed, uFade;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 color = max(inputColor.rgb, 0.0);
  color = mix(vec3(dot(color, LUMA)), color, uSaturation);
  color = clamp(color * uGain + uLift * (1.0 - color), 0.0, 1.0);
  vec3 curved = color * color * (3.0 - 2.0 * color);
  color = mix(color, curved, clamp((uContrast - 1.0) * 2.2, 0.0, 0.6));

  vec2 fromCenter = uv - 0.5;
  fromCenter.x *= mix(1.0, resolution.x / resolution.y, 0.55);
  color *= 1.0 - uVignette * smoothstep(0.22, 0.95, length(fromCenter));

  // two sizes of grain, as large on a small canvas as on a full one, strongest in the mid tones
  vec2 grainUv = uv * resolution * (1080.0 / max(resolution.y, 1.0)) * 0.72;
  float grain = valueNoise2d(grainUv + uSeed * vec2(91.7, 47.3))
    + valueNoise2d(grainUv * 2.1 - uSeed * vec2(33.1, 71.9)) * 0.6 - 0.8;
  float luma = clamp(dot(color, LUMA), 0.0, 1.0);
  color += grain * uGrain * (0.17 + 0.83 * (1.0 - abs(luma * 2.0 - 1.0)));

  color *= 1.0 + uFlicker * (hash12(vec2(uSeed, 3.0)) - 0.5);
  outputColor = vec4(max(color * (1.0 - uFade), 0.0), inputColor.a);
}
