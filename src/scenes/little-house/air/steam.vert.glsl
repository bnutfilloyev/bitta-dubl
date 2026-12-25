#include <common>
#include <little_house_points>

void main() {
  float age = fract(uTime * 0.10 * (0.7 + 0.5 * aSeed) + aSeed * 7.0);
  vec3 puff = position + vec3(
    0.05 * age + 0.05 * age * sin(uTime * 0.8 + aSeed * 9.0 + age * 4.0),
    0.42 * age,
    0.03 * age * cos(uTime * 0.6 + aSeed * 17.0)
  );
  vColor = vec3(0.026, 0.033, 0.042) * uAirLevel * sin(PI * age) * (1.0 - age);
  vec4 view = modelViewMatrix * vec4(puff, 1.0);
  gl_PointSize = min(pixelsAt(view, 10.0 + 46.0 * age), 90.0);
  gl_Position = projectionMatrix * view;
}
