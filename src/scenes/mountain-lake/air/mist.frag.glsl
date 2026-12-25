#include <value_noise>
#include <mountain_lake_headlights>

uniform float uDensity, uSeed, uWindTime, uDaylight, uDawn, uFullPower;
varying vec2 vOnVeil;
varying vec3 vPosition;

void main() {
  float clouds = fbm(vec3(
    vPosition.x * 0.55 - uWindTime * 0.11,
    vPosition.y * 1.9 + uWindTime * 0.02,
    uWindTime * 0.045 + uSeed
  ));
  float alpha = smoothstep(0.30, 0.78, clouds) * uDensity
    * smoothstep(0.0, 0.30, vOnVeil.y) * (1.0 - smoothstep(0.35, 1.0, vOnVeil.y))
    * smoothstep(0.0, 0.2, vOnVeil.x) * (1.0 - smoothstep(0.8, 1.0, vOnVeil.x));

  vec3 toHeadlights;
  vec3 headlights = headlightsAt(vPosition, toHeadlights);
  vec3 color = vec3(0.17, 0.20, 0.32) * mix(vec3(1.0), vec3(1.25, 0.92, 0.88), uDawn) * uDaylight
    + headlights * 0.050;
  gl_FragColor = vec4(
    color * uFullPower,
    clamp(alpha * (0.75 + headlights.r * 0.35), 0.0, 0.7)
  );
}
