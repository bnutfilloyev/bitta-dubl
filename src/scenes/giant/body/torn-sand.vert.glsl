#include <giant_sand>
uniform float uGust;
/** 0..1, how much sand pours while he moves */
uniform float uPour;

/** Falls from his undersides and his beard down to the ground. Returns the opacity. */
float pour(inout Grain grain, float way, float overhang) {
  float fall = way * way * (1.3 + 1.5 * grain.more.z);
  float ground = groundAt(grain.position.xz) + 0.01;
  grain.position.y = max(grain.position.y - 0.02 - fall, ground);
  grain.position.x += 0.03 + fall * 0.16 * (0.5 + uGust);
  grain.heading = vec3(0.12, -1.0, 0.0);
  return smoothstep(0.0, 0.04, way) * (1.0 - way * way) * overhang * grain.solid
    * (0.18 + 0.82 * uPour);
}

/** Blows off his edges on the side away from the wind. Returns the opacity. */
float blowOff(inout Grain grain, float way) {
  vec3 normal = grain.bodyNormal;
  float reach = pow(way, 1.35) * (0.55 + 1.9 * grain.random.z * grain.random.z);
  vec3 eddies = flow(grain.position * 1.1 + vec3(-uTime * 1.1, 0.0, 0.0));
  grain.position += normal * 0.02 + vec3(1.0, 0.02, 0.05) * reach + eddies * 0.24 * way;
  grain.position.y -= way * way * 0.35 * grain.random.w;
  float lee = smoothstep(-0.35, 0.5, normal.x * 0.8 + normal.y * 0.6);
  return smoothstep(0.0, 0.06, way) * pow(1.0 - way, 1.5) * lee * grain.solid
    * (0.55 + 0.45 * uGust);
}

/** Sand that keeps leaving the finished giant. */
void main() {
  Grain grain = readGrain();
  takePose(grain);
  gather(grain);
  erode(grain);

  vec4 random = grain.random;
  grain.size *= 1.0 - beardTip(grain) * 0.45 * step(0.35, random.x);
  float way = fract(uTime * (0.16 + 0.22 * random.x) + random.y);
  float underside = smoothstep(0.10, 0.70, -grain.bodyNormal.y);
  float overhang = max(underside, lowerFace(grain, 3.10, 3.55));
  bool isPouring = overhang > 0.01 && grain.more.w <= 0.75;
  float opacity = isPouring ? pour(grain, way, overhang) : blowOff(grain, way);
  if (opacity < 0.004) grain.size = 0.0;

  vec4 view = modelViewMatrix * vec4(grain.position, 1.0);
  float distance;
  vec3 toEye = towardsEye(grain, distance);
  vec3 light = colorOfLight(lightOn(grain, toEye));
  float radius = 0.0050 + 0.0055 * random.w * random.w;
  float diameter = diameterOf(radius * grain.size * sqrt(uGrainSize), view);
  drawGrain(grain, view, diameter, 0.0, vec4(litSand(grain, light, distance) * 1.25, opacity));
}
