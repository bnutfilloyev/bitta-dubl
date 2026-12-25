#include <value_noise>
#include <mountain_lake_stage_light>

varying vec3 vPosition, vNormal;
varying float vReach;

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = vNormal / max(length(vNormal), 1e-5);
  if (dot(normal, toEye) < 0.0) normal = -normal;

  float bark = valueNoise(vPosition * vec3(60.0, 150.0, 60.0));
  vec3 green = vec3(0.20, 0.205, 0.165);
  vec3 brown = vec3(0.105, 0.092, 0.062);
  vec3 albedo = mix(green, brown, smoothstep(0.02, 0.35, vReach)) * (0.55 + 0.7 * bark);
  Matter wood = Matter(albedo, vec3(0.0), 0.0);
  vec3 color = lightMatter(wood, vPosition, normal, toEye, vec4(0.62, 0.55, 0.5, 0.6), 0.6);
  gl_FragColor = vec4(color * uFullPower, 1.0);
}
