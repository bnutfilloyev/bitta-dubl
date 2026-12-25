#include <mayors_chair_points>

void main() {
  vec3 seed = position;
  float phase = seed.x * 40.0;
  float speed = 1.0 + seed.y * 1.6;
  vec3 moth = vec3(
    sin(uTime * speed * 1.7 + phase) * (0.16 + 0.3 * seed.z),
    -0.06 + 0.16 * sin(uTime * speed * 2.3 + phase * 2.0),
    cos(uTime * speed * 1.9 + phase * 1.3) * (0.16 + 0.25 * seed.y)
  );
  float wings = 0.6 + 0.5 * sin(uTime * 31.0 * speed + phase);
  vColor = vec3(1.6, 1.0, 0.4) * uLevel * wings;

  vec4 view = modelViewMatrix * vec4(moth, 1.0);
  gl_PointSize = clamp(pointSize(0.026, view), 2.0, 10.0);
  gl_Position = projectionMatrix * view;
}
