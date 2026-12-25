#include <crew_light_cone>
#include <film_frame>
#include <value_noise>
const float APEX_ABOVE_BULB = MOUTH / WIDENING;
const float COS_SQUARED = 1.0 / (1.0 + WIDENING * WIDENING);
const vec2 NOWHERE = vec2(1.0, 0.0);

uniform float uTime, uIntensity;
uniform sampler3D uSmoke;
varying vec3 vPositionWorld;
varying vec3 vBulb;
varying vec3 vAim;
varying float vLevel;

float smokeAt(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = p - cell;
  return texture(uSmoke, (cell + f * f * (3.0 - 2.0 * f) + 0.5) / float(SMOKE_SIZE)).r;
}

/** Where the ray enters and leaves the endless cone, in metres from the camera. */
vec2 crossCone(vec3 ray, vec3 fromApex) {
  float rayDown = dot(ray, vAim);
  float cameraDown = dot(fromApex, vAim);
  // a * way * way + 2 * b * way + c = 0
  float a = rayDown * rayDown - COS_SQUARED;
  float b = rayDown * cameraDown - COS_SQUARED * dot(ray, fromApex);
  float c = cameraDown * cameraDown - COS_SQUARED * dot(fromApex, fromApex);
  if (abs(a) < 1e-4) a = 1e-4;
  float root = b * b - a * c;
  if (root <= 0.0) return NOWHERE;
  root = sqrt(root);
  float first = (-b - root) / a;
  float second = (-b + root) / a;
  // the formula knows a second cone above the apex, which is not lit
  bool firstIsBelow = cameraDown + first * rayDown > 0.0;
  bool secondIsBelow = cameraDown + second * rayDown > 0.0;
  if (firstIsBelow && secondIsBelow) return vec2(min(first, second), max(first, second));
  if (!firstIsBelow && !secondIsBelow) return NOWHERE;
  float edge = firstIsBelow ? first : second;
  return rayDown > 0.0 ? vec2(edge, 60.0) : vec2(0.0, edge);
}

/** Cuts off what is under the floor, above the bulb, and in the other half of the cone. */
vec2 cutToHalf(vec2 way, vec3 ray) {
  vec3 toBulb = vBulb - cameraPosition;
  way.x = max(way.x, 0.05);
  if (ray.y < -1e-4) way.y = min(way.y, (0.01 - cameraPosition.y) / ray.y);

  float rayDown = dot(ray, vAim);
  if (abs(rayDown) > 1e-4) {
    float bulbHeight = dot(toBulb, vAim) / rayDown;
    if (rayDown > 0.0) way.x = max(way.x, bulbHeight);
    else way.y = min(way.y, bulbHeight);
  }

  vec3 facing = vAim * dot(toBulb, vAim) - toBulb;
  facing /= max(length(facing), 1e-3);
  float approach = dot(ray, facing);
  float middle = abs(approach) > 1e-4 ? dot(toBulb, facing) / approach : 1e4;
#ifdef FAR_HALF
  way.x = max(way.x, middle);
#else
  way.y = min(way.y, middle);
#endif
  return way;
}

float litSmoke(vec3 p) {
  vec3 fromBulb = p - vBulb;
  vec3 fromApex = fromBulb + vAim * APEX_ABOVE_BULB;
  float cosine = dot(fromApex, vAim) / max(length(fromApex), 1e-3);
  float light = smoothstep(0.829, 0.905, cosine) * (0.50 + 0.50 * smoothstep(0.90, 0.99, cosine))
    / (0.10 + dot(fromBulb, fromBulb))
    * mix(1.0, 0.15, smoothstep(0.45, 1.20, dot(fromBulb, vAim)))
    * smoothstep(0.0, 0.25, p.y);

  vec3 drift = uTime * vec3(0.05, -0.09, 0.03);
  float smoke = smokeAt(p * 1.5 + drift);
#ifdef FINE_SMOKE
  smoke *= 0.55 + 0.9 * smokeAt(p * 4.3 - drift * 1.6);
#endif
  return light * (0.22 + 1.5 * smoke);
}

void main() {
  vec3 ray = normalize(vPositionWorld - cameraPosition);
  vec3 fromApex = cameraPosition - vBulb + vAim * APEX_ABOVE_BULB;
  vec2 way = cutToHalf(crossCone(ray, fromApex), ray);
  if (way.y - way.x < 0.002) discard;

  float stepLength = (way.y - way.x) / float(STEPS);
  float offset = hash13(vec3(gl_FragCoord.xy, filmFrame(uTime)));
  float sum = 0.0;
  for (int i = 0; i < STEPS; i++) {
    sum += litSmoke(cameraPosition + ray * (way.x + (float(i) + offset) * stepLength));
  }

  vec3 hue = mix(vec3(1.0, 0.50, 0.19), vec3(1.0, 0.66, 0.35), smoothstep(0.4, 4.0, sum));
  float nearLens = smoothstep(0.2, 1.4, length(vPositionWorld - cameraPosition));
  gl_FragColor = vec4(hue * sum * stepLength * vLevel * uIntensity * nearLens, 1.0);
}
