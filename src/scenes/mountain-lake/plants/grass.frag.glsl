#include <mountain_lake_stage_light>

/** Strength of each lamp in the light of grass.bin. It is taken out, lightMatter brings its own. */
const vec4 LAMP_STRENGTH = vec4(0.62, 1.10, 1.50, 0.52);

varying vec3 vPosition, vNormal;
varying float vSeed, vAlong;
varying vec4 vLight;

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = normalize(vNormal);
  if (dot(normal, toEye) < 0.0) normal = -normal;

  // blades are thinner than a pixel, and with MSAA the varyings run far out of their range there:
  // without the clamps such pixels flash
  float seed = clamp(vSeed, 0.0, 1.0);
  float along = clamp(vAlong, 0.0, 1.0);
  vec3 albedo = mix(vec3(0.080, 0.078, 0.032), vec3(0.215, 0.180, 0.085), seed)
    * (0.55 + 0.75 * along);
  vec4 reached = clamp(vLight, 0.0, 2.2) / LAMP_STRENGTH * mix(0.45, 1.0, along);
  Matter straw = Matter(albedo, albedo * vec3(0.85, 0.80, 0.42), 0.012);
  vec3 up = normalize(normal + vec3(0.0, 0.35, 0.0));
  vec3 color = lightMatter(straw, vPosition, up, toEye, reached, 0.20 + 0.80 * along);
  gl_FragColor = vec4(min(color, vec3(2.0)) * uFullPower, 1.0);
}
