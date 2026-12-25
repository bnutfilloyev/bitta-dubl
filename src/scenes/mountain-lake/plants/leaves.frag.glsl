#include <mountain_lake_stage_light>

varying vec3 vPosition, vNormal;
varying vec2 vOnLeaf;
varying float vTwist, vOpenness, vSeed;
varying vec4 vReached;

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = normalize(vNormal);
  if (dot(normal, toEye) < 0.0) normal = -normal;

  vec3 upperSide = mix(vec3(0.046, 0.080, 0.032), vec3(0.125, 0.130, 0.040), vSeed * vSeed);
  vec3 underside = mix(vec3(0.120, 0.150, 0.110), vec3(0.200, 0.225, 0.185), vSeed);
  vec3 albedo = gl_FrontFacing ? upperSide : underside;
  vec3 yellow = vec3(0.26, 0.20, 0.055);
  albedo = mix(albedo, yellow, step(0.93, vTwist) * 0.7);

  float fromMidrib = abs(vOnLeaf.x);
  float midrib = 1.0 - smoothstep(0.0004, 0.0016, fromMidrib);
  float veins = smoothstep(0.55, 1.0, sin((vOnLeaf.y - fromMidrib * 0.75) * 900.0));
  albedo *= 0.90 + 0.55 * midrib + 0.16 * veins;

  Matter leaf = Matter(albedo, vec3(0.075, 0.105, 0.020) * 0.6, gl_FrontFacing ? 0.085 : 0.012);
  float openness = 0.35 + 0.65 * clamp(vOpenness, 0.0, 1.0);
  vec4 reached = clamp(vReached, 0.0, 1.0);
  vec3 color = lightMatter(leaf, vPosition, normal, toEye, reached, openness);
  gl_FragColor = vec4(min(color, vec3(2.0)) * uFullPower, 1.0);
}
