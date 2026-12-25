#include <value_noise>

uniform sampler2D uTexture;
/** light that is white in the texture */
uniform float uRange;
uniform vec3 uDeer, uEye;
/** 0..1, it comes out of the mist in flakes */
uniform float uPresence;
uniform float uDawn, uFullPower, uWindTime;
varying vec2 vTextureUv;
varying vec3 vPosition, vNormal;

void main() {
  float flakes = valueNoise(vPosition * 34.0) * 0.7 + valueNoise(vPosition * 90.0) * 0.3;
  float alpha = smoothstep(flakes * 0.75, flakes * 0.75 + 0.25, uPresence * 1.02);
  if (alpha < 0.01) discard;

  vec3 texel = texture2D(uTexture, vTextureUv).rgb;
  vec3 normal = vNormal / max(length(vNormal), 1e-4);
#ifdef IS_REFLECTION
  // seen from the lens its back would stay black, seen from above the rim light gives it a sheen
  vec3 toEye = normalize(uEye - vPosition);
#else
  vec3 toEye = normalize(uEye - vPosition - uDeer);
#endif
  float rim = pow(max(1.0 - abs(dot(normal, toEye)), 0.0), 2.2);
  float sunlit = max(dot(normal, normalize(vec3(-0.75, 0.45, -0.35))), 0.0);

  // it stands far away in the haze
  vec3 color = mix(texel * texel * uRange * 0.42, vec3(0.070, 0.085, 0.135), 0.20)
    * mix(0.75, 1.15, uDawn);
  vec3 dawn = (vec3(1.0, 0.56, 0.40) * rim * 0.62 + vec3(0.9, 0.42, 0.30) * sunlit * 0.20) * uDawn;
#ifdef IS_REFLECTION
  color *= 0.45;
  dawn *= 0.4;
#endif
  color += dawn + vec3(0.5, 0.5, 0.72) * (1.0 - alpha) * alpha * 0.5;
#ifdef IS_REFLECTION
  float ripples = valueNoise(
    vec3(vPosition.x * 5.0, vPosition.y * 46.0 - uWindTime * 1.1, uWindTime * 0.5)
  );
  alpha *= 0.62 * (0.55 + 0.6 * ripples);
#endif
  gl_FragColor = vec4(color * uFullPower, alpha);
}
