#include <giant_sand>
/** Dark, packed sand right under the grains, so that nobody can see through the giant. */
void main() {
  Grain grain = readGrain();
  float thinness = max(-aNormal.w, 0.0);
  float depth = (0.030 + grain.gap * 0.55) * (1.0 - 0.75 * thinness);
  grain.restPosition -= grain.restNormal * depth;
  takePose(grain);
  gather(grain);
  erode(grain);
  grain.size *= 1.0 - beardTip(grain) * 0.75;
  grain.size *= smoothstep(0.80, 1.0, grain.settled) * (1.0 - 0.62 * grain.loosened)
    * (1.0 - smoothstep(0.0, 0.08, grain.torn));

  vec4 view = modelViewMatrix * vec4(grain.position, 1.0);
  float distance;
  vec3 toEye = towardsEye(grain, distance);
  float facing = dot(grain.bodyNormal, toEye);
  if (facing < 0.0) grain.size = 0.0;

  Light light = lightOn(grain, toEye);
  vec3 lightColor = vec3(2.1, 1.42, 0.42) * light.key
    + vec3(0.44, 0.36, 0.08) * light.rim * light.open
    + vec3(0.75, 0.21, 0.02) * light.fire * light.open
    + vec3(0.048, 0.035, 0.010) * light.fill
    + vec3(0.15, 0.09, 0.02) * light.bounce;
  lightColor *= 0.12 + 0.88 * light.open * light.open;

  // smaller at the outline and where he is thin, so that no core shows beside the grains
  float radius = grain.gap * 1.75 * smoothstep(-0.02, 0.42, facing) * (1.0 - 0.68 * thinness)
    * (0.55 + 0.45 * light.open);
  float diameter = diameterOf(radius * grain.size * uGrainSize, view);
  drawGrain(grain, view, diameter, 0.0, vec4(litSand(grain, lightColor, distance), 1.0));
}
