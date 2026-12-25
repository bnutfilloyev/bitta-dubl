#include <clockwork_sunlight>

uniform vec3 uSunColor;
uniform mat4 uWorldToSet;
/** 1 = snow lies on what faces up, 0 = the bare floor of the film stage */
uniform float uSnowy;

/** Dusk and the sun that falls through the clock, for everything that stands still. */
vec3 daylightOn(vec3 light, vec3 hue, float grain) {
  light *= mix(1.0, 0.55, uDusk);
  vec3 point = (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
  vec3 normal = normalize(mat3(uWorldToSet) * vNormalWorld);
  float lambert = max(dot(normal, normalize(uSunPosition - point)), 0.0);
  // the wall with the dial stands against the light
  if (lambert <= 0.0 || point.z <= -11.0) return light;

  vec3 snow = vec3(0.80, 0.86, 0.92);
  vec3 ofSet = mix(hue * 0.22, snow, smoothstep(0.35, 0.75, normal.y));
  vec3 albedo = mix(hue * 0.05, ofSet, uSnowy);
  float sun = sunAt(point, 1.1);
  return light
    + albedo * uSunColor * lambert * sun * sun * grain * (1.0 - smoothstep(-1.5, 1.5, point.z));
}
