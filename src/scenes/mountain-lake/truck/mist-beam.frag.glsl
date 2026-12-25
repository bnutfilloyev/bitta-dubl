#include <film_frame>
#include <value_noise>
#include <mountain_lake_measures>
#include <mountain_lake_headlights>

const float COSINE_SQUARED = CONE_COSINE * CONE_COSINE;
const float FAR = 60.0;

uniform vec3 uEye;
uniform float uLevel, uRedShaft, uWindTime, uFullPower;
uniform bool uIsInside;
uniform sampler3D uSmoke;
varying vec3 vPosition;

float smokeAt(vec3 point) {
  return texture(uSmoke, point / 16.0).r;
}

/** Where a ray from the eye enters and leaves the beam. It misses the beam when y <= x. */
vec2 insideBeam(vec3 ray) {
  const vec2 MISSED = vec2(0.0);
  vec3 fromLamp = uEye - uHeadlights[LAMP];
  float rayAlong = dot(ray, uHeadlightDirection);
  float eyeAlong = dot(fromLamp, uHeadlightDirection);

  // the points of a cone solve a square equation: a * t^2 + 2 * b * t + c = 0
  float a = rayAlong * rayAlong - COSINE_SQUARED;
  float b = rayAlong * eyeAlong - dot(ray, fromLamp) * COSINE_SQUARED;
  float c = eyeAlong * eyeAlong - dot(fromLamp, fromLamp) * COSINE_SQUARED;
  float discriminant = b * b - a * c;
  if (discriminant < 0.0) return MISSED;
  if (abs(a) < 1e-4) a = a < 0.0 ? -1e-4 : 1e-4;
  float root = sqrt(discriminant);
  float first = min((-b - root) / a, (-b + root) / a);
  float second = max((-b - root) / a, (-b + root) / a);

  float enter = first;
  float leave = second;
  if (a < 0.0) {
    // both hits may lie on the mirrored cone behind the lamp
    if (eyeAlong + rayAlong * 0.5 * (first + second) < 0.0) return MISSED;
  } else if (rayAlong > 0.0) {
    enter = second;
    leave = FAR;
  } else {
    enter = -FAR;
    leave = first;
  }

  // the beam starts in front of the glass and ends in the mist
  if (abs(rayAlong) > 1e-4) {
    float atEnd = (BEAM_LENGTH - eyeAlong) / rayAlong;
    float atGlass = (0.06 - eyeAlong) / rayAlong;
    enter = max(enter, min(atEnd, atGlass));
    leave = min(leave, max(atEnd, atGlass));
  }
  // nothing shines below the road and behind the backdrop
  if (ray.y < -1e-4) leave = min(leave, (0.45 - uEye.y) / ray.y);
  leave = min(leave, (uEye.z + BACKDROP_DISTANCE - 0.6) / max(-ray.z, 0.05));
  return vec2(max(enter, 0.0), leave);
}

/** Light that the mist scatters at a point of the beam. */
vec3 scatteredAt(vec3 point) {
  vec3 ray = point - uHeadlights[LAMP];
  float reach = max(length(ray), 0.02);
  vec3 direction = ray / reach;
  float inBeam = dot(direction, uHeadlightDirection);
  float profile = 0.13 * smoothstep(CONE_COSINE, 0.99, inBeam) + 0.95 * exp((inBeam - 1.0) * 150.0);
  // the ribbed glass of the lamp breaks the beam into rays
  profile *= 0.45 + 1.10 * smokeAt(vec3(
    direction.y * 30.0 + uHeadlights[LAMP].z * 3.0,
    (direction.x - direction.z) * 26.0,
    1.0
  ));

  vec3 drift = vec3(-0.30, 0.03, 0.08) * uWindTime;
  float smoke = smokeAt(point * vec3(0.75, 1.7, 0.75) + drift);
  float mist = (0.10 + 3.68 * smoke * smoke * smoke) * exp(-max(point.y - 0.7, 0.0) * 0.45);

  vec3 passed = passedAt(LAMP, ray);
  passed *= 1.0 + uRedShaft * max(passed.r - passed.g, 0.0);
  float falloff = (1.0 - smoothstep(BEAM_LENGTH * 0.55, BEAM_LENGTH, reach))
    / (0.16 + reach * reach * 0.17 + reach * 0.12);
  return passed * profile * mist * falloff;
}

void main() {
  // Every ray may march only once: outside of the cone at its front, inside at its back. As a
  // choice of `side` in the material this would compile a second program in the middle of the film.
  if (uIsInside == gl_FrontFacing) discard;
  vec3 ray = normalize(vPosition - uEye);
  vec2 span = insideBeam(ray);
  if (span.y <= span.x) discard;

  float stride = (span.y - span.x) / float(STEPS);
  float jitter = hash13(vec3(gl_FragCoord.xy, filmFrame(uWindTime)));
  vec3 light = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    light += scatteredAt(uEye + ray * (span.x + (float(i) + jitter) * stride));
  }
  // mist is brightest when one looks towards the lamp
  float towardsLamp = 0.90 / max(1.42 + 1.05 * dot(uHeadlightDirection, ray), 0.05);
  vec3 color = vec3(1.0, 0.87, 0.69) * light * stride * towardsLamp * uLevel * uFullPower;
  gl_FragColor = vec4(min(color, vec3(3.0)), 1.0);
}
