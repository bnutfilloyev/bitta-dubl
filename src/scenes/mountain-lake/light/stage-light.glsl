#include <mountain_lake_stage_lamps>
#include <mountain_lake_headlights>

const vec3 SKY_LIGHT = vec3(0.062, 0.088, 0.155);
const vec3 GROUND_LIGHT = vec3(0.020, 0.019, 0.018);

uniform vec3 uEye;
/** level of the sky and the stage lamps, which dusk dims. The headlights do not depend on it */
uniform float uDaylight;
/** lamp power of the set without the dusk */
uniform float uFullPower;
#ifdef IS_SCARF
uniform float uCabLight;
#endif

struct Matter {
  vec3 albedo;
  /** colour of the light that shines through from behind */
  vec3 translucence;
  float gloss;
};

/** How bright the stage lamps are at a point. */
float stageLevelAt(vec3 point) {
#ifdef IS_SCARF
  // it flies through the whole set and must not get dark outside the pool
  return uDaylight * (1.0 + 0.9 * uCabLight);
#else
  return uDaylight * lampPoolAt(point);
#endif
}

float highlight(vec3 normal, vec3 toLamp, vec3 toEye, float sharpness) {
  return pow(clamp(dot(normal, normalize(toLamp + toEye)), 0.0, 1.0), sharpness);
}

/**
 * Lights what moves in the same way as the baked set around it. `reached` is the share of each lamp
 * that reaches the point: side, rose, blue, front. `openness` is the same for the sky.
 */
vec3 lightMatter(
  Matter matter, vec3 point, vec3 normal, vec3 toEye, vec4 reached, float openness
) {
  vec3 side = SIDE_LAMP * reached.x;
  vec3 rose = ROSE_LAMP * reached.y;
  vec3 blue = BLUE_LAMP * reached.z;
  vec3 front = FRONT_LAMP * reached.w;
  float facingSide = dot(normal, TO_SIDE_LAMP);
  float facingRose = dot(normal, TO_ROSE_LAMP);
  float facingBlue = dot(normal, TO_BLUE_LAMP);
  float facingFront = dot(normal, TO_FRONT_LAMP);

  vec3 reflected = side * max(facingSide, 0.0) + rose * max(facingRose, 0.0)
    + blue * max(facingBlue, 0.0) + front * max(facingFront * 0.8 + 0.2, 0.0)
    + mix(GROUND_LIGHT, SKY_LIGHT, normal.y * 0.5 + 0.5) * openness * 1.6;
  vec3 through = side * max(-facingSide, 0.0) + rose * max(-facingRose, 0.0)
    + blue * max(-facingBlue, 0.0) + front * max(-facingFront, 0.0);
  vec3 shine = side * highlight(normal, TO_SIDE_LAMP, toEye, 26.0)
    + rose * highlight(normal, TO_ROSE_LAMP, toEye, 26.0)
    + blue * highlight(normal, TO_BLUE_LAMP, toEye, 26.0);
  vec3 stage = matter.albedo * reflected + matter.translucence * through + matter.gloss * shine;

  vec3 toHeadlights;
  vec3 headlights = headlightsAt(point, toHeadlights);
  float facing = dot(normal, toHeadlights);
  vec3 beam = matter.albedo * max(facing, 0.0) + matter.translucence * max(-facing, 0.0) * 1.5
    + matter.gloss * highlight(normal, toHeadlights, toEye, 30.0);
  return stage * stageLevelAt(point) + headlights * beam;
}
