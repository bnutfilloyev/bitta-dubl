#include <crew_chairs>
#include <value_noise>
uniform vec2 uHalfSize;
uniform vec3 uMirrorBulbs[MIRROR_BULBS];
uniform vec3 uLamps[CHAIRS];
uniform float uLampLevel[CHAIRS];
uniform float uPower, uEvening, uCenterLight;
varying vec3 vPoint;
varying vec3 vEye;

/** How far the reflected ray passes a lamp, in metres. */
float distanceTo(vec3 lamp, vec3 ray) {
  vec3 toLamp = lamp - vPoint;
  return length(toLamp - ray * dot(toLamp, ray));
}

float isAhead(vec3 lamp, vec3 ray) {
  return step(0.0, dot(lamp - vPoint, ray));
}

void main() {
  vec3 ray = normalize(vPoint - vEye);
  ray.z = -ray.z;
  float level = uLampLevel[MIRROR_CHAIR];

  float smears = fbm(vec3(vPoint.xy * vec2(9.0, 5.0), 2.0));
  float brighterAbove = 0.35 + 0.65 * smoothstep(-uHalfSize.y, uHalfSize.y, vPoint.y);
  vec3 color = vec3(1.0, 0.60, 0.30) * level * brighterAbove
    * (0.010 + 0.050 * smoothstep(0.45, 0.80, smears));
  color += vec3(0.05, 0.08, 0.16) * uEvening * 0.20;
  color += vec3(1.0, 0.7, 0.4) * uCenterLight * 0.02;

  for (int i = 0; i < MIRROR_BULBS; i++) {
    float off = distanceTo(uMirrorBulbs[i], ray);
    float bulb = (1.0 - smoothstep(0.0285, 0.0315, off)) * isAhead(uMirrorBulbs[i], ray);
    float halo = 0.55 * exp(-off * 22.0) + 0.10 * exp(-off * 6.0);
    color += vec3(1.0, 0.70, 0.38) * level * (9.0 * bulb + halo);
  }
  for (int i = 0; i < CHAIRS; i++) {
    float off = distanceTo(uLamps[i], ray);
    float shade = 5.0 * (1.0 - smoothstep(0.11, 0.15, off)) + 0.25 * exp(-off * 5.0);
    color += vec3(1.0, 0.66, 0.34) * uLampLevel[i] * isAhead(uLamps[i], ray) * shade;
  }

  vec2 toEdge = uHalfSize - abs(vPoint.xy);
  float edge = 1.0 - smoothstep(0.002, 0.006, min(toEdge.x, toEdge.y));
  color += vec3(1.0, 0.72, 0.42) * level * 0.8 * edge;
  gl_FragColor = vec4(color * uPower, 1.0);
}
