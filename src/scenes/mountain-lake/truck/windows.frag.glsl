#include <value_noise>

uniform sampler2D uPainting;
uniform vec3 uEye;
uniform float uFullPower;
varying vec3 vPosition, vNormal;

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = vNormal / max(length(vNormal), 1e-4);
  if (dot(normal, toEye) < 0.0) normal = -normal;
  vec3 ray = reflect(-toEye, normal);

  float turn = atan(ray.x, abs(ray.z) + 0.3) * 0.45 + 0.5;
  vec2 onPainting = clamp(vec2(turn, 0.65 - ray.y * 0.8), 0.02, 0.98);
  vec3 mountains = texture2D(uPainting, onPainting, 2.0).rgb * 0.5;
  vec3 mirrored = mix(mountains, vec3(0.12, 0.17, 0.33), smoothstep(0.55, 0.9, ray.y));

  float fresnel = 0.05 + 0.95 * pow(max(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 0.0), 4.0);
  float dirt = smoothstep(0.45, 0.8, fbm(vPosition * 3.0)) * 0.05
    + smoothstep(0.62, 0.8, valueNoise(vPosition * 46.0)) * 0.035;
  vec3 color = mirrored * fresnel * 1.1 + vec3(0.5, 0.62, 0.9) * dirt * 0.6;
  gl_FragColor = vec4(color * uFullPower, fresnel * 0.55 + dirt);
}
