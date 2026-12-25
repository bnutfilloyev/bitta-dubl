#include <mountain_lake_stage_lamps>
#include <mountain_lake_headlights>

uniform mat4 uWorldToSet;
uniform float uDaylight, uFullPower;
/** 1 = lamps and lit windows of this surface keep their glow at dusk */
uniform float uHasLamps;

/** The bake has no relief, so its brightness stands in for the height of the surface. */
vec3 roughened(vec3 normal, vec3 point, float height) {
  vec3 alongX = dFdx(point);
  vec3 alongY = dFdy(point);
  vec3 slopeX = cross(alongY, normal);
  vec3 slopeY = cross(normal, alongX);
  float area = dot(alongX, slopeX);
  vec3 slope = sign(area) * (dFdx(height) * slopeX + dFdy(height) * slopeY);
  vec3 rough = abs(area) * normal - 0.016 * slope;
  return rough / max(length(rough), 1e-9);
}

/** Adds what is not in the bake: the dark foreground, and the headlights with their shadows. */
vec3 relight(vec3 light, vec3 baked, vec3 facing) {
  vec3 point = (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
  vec3 normal = normalize(mat3(uWorldToSet) * facing);
  float luma = dot(baked, vec3(0.3, 0.6, 0.1));
  float pool = lampPoolAt(point);

  float isLamp = smoothstep(0.12, 0.34, (baked.r - baked.b) / (luma + 0.02))
    * smoothstep(0.10, 0.40, luma) * uHasLamps;
  light *= pool * mix(1.0, 1.0 / max(uDaylight * pool, 0.2), isLamp);

  vec3 toHeadlights;
  vec3 headlights = headlightsAt(point, toHeadlights);
  if (headlights.r <= 0.002) return light;
  float lambert = max(dot(roughened(normal, point, luma / (luma + 0.05)), toHeadlights), 0.0);
  vec3 albedo = baked / (luma + 0.012) * vec3(1.22, 1.0, 0.74)
    * (0.035 + 0.36 * smoothstep(0.0, 0.16, luma));
  float strength = lambert * 1.25 + 0.06 + 0.16 * smoothstep(0.6, 0.95, normal.y);
  return light + headlights * uFullPower * albedo * strength;
}
