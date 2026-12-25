#include <crew_chairs>
#include <value_noise>
/** Dimensions of 35 mm film, in millimetres. */
const float WIDTH = 35.0;
const float PICTURE_WIDTH = 22.0;
const float PITCH = 4.75;
const vec2 HALF_HOLE = vec2(1.4, 0.99);
const float EDGE_TO_HOLE = 3.4;
const float HOLES_PER_PICTURE = 4.0;
/** The pictures of one shot look alike. */
const float PICTURES_PER_SHOT = 9.0;

const vec3 EVENING_SKY = vec3(0.12, 0.22, 0.55);
const vec3 CENTER_HUE = vec3(1.0, 0.74, 0.46);

uniform float uPower, uEvening, uCenterLight;
uniform float uLampLevel[CHAIRS];
varying vec2 vOnFilm;
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying float vStrip;

bool isInHole(float holes) {
  vec2 fromHole = vec2(
    min(vOnFilm.x, 1.0 - vOnFilm.x) * WIDTH - EDGE_TO_HOLE,
    (fract(holes) - 0.5) * PITCH
  );
  // rounded corners
  vec2 outside = abs(fromHole) - HALF_HOLE + 0.5;
  return length(max(outside, 0.0)) + min(max(outside.x, outside.y), 0.0) < 0.5;
}

/** A tiny landscape with a low sun, other colours for every shot. */
vec3 landscape(vec2 place, float picture) {
  float shot = floor(picture / PICTURES_PER_SHOT) + vStrip * 7.0;
  float horizon = 0.35 + 0.25 * hash13(vec3(shot, 1.0, 2.0));
  vec3 tone = 0.5 + 0.5 * cos(6.28 * (hash13(vec3(shot, 3.0, 1.0)) + vec3(0.0, 0.18, 0.42)));
  vec3 ground = mix(vec3(0.62, 0.50, 0.38), tone, 0.38);
  vec3 sky = mix(vec3(0.9, 0.62, 0.34), ground, 0.45);
  float isSky = 1.0 - smoothstep(horizon - 0.05, horizon + 0.05, place.y);
  vec3 color = mix(ground * 0.35, sky, isSky);

  vec2 sun = vec2(0.3 + 0.108 * fract(picture / PICTURES_PER_SHOT), 0.45);
  float disc = 1.0 - smoothstep(0.10, 0.13, length(place - sun));
  color = mix(color, vec3(1.0, 0.9, 0.7), disc * 0.8);
  return color * (0.7 + 0.5 * valueNoise(vec3(place * 6.0, shot)));
}

void main() {
  float holes = vOnFilm.y * 1000.0 / PITCH;
  if (isInHole(holes)) discard;

  float pictures = holes / HOLES_PER_PICTURE;
  vec2 place = vec2((vOnFilm.x - 0.5) * WIDTH / PICTURE_WIDTH + 0.5, fract(pictures));
  float isPicture = step(0.0, place.x) * step(place.x, 1.0) * step(0.08, place.y)
    * step(place.y, 0.92);
  vec3 film = mix(vec3(0.050, 0.026, 0.013), landscape(place, floor(pictures)) * 0.30, isPicture);

  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  float facing = abs(dot(vNormalWorld, toCamera));
  float glint = abs(dot(vNormalWorld, normalize(toCamera + vec3(0.1, 0.9, 0.2))));
  float shine = pow(max(1.0 - facing, 0.0), 3.0) * 0.8 + pow(clamp(glint, 0.0, 1.0), 24.0) * 1.4;

  vec3 lamp = vec3(1.0, 0.70, 0.40) * uLampLevel[FILM_BIN_CHAIR];
  vec3 through = lamp * 1.1 + vec3(0.16, 0.26, 0.55) * uEvening * 0.55
    + CENTER_HUE * uCenterLight * 0.5;
  vec3 reflected = lamp * 0.34 + EVENING_SKY * uEvening * 0.5 + CENTER_HUE * uCenterLight * 0.25;
  gl_FragColor = vec4((film * through + shine * reflected) * uPower, 1.0);
}
