#include <value_noise_2d>
struct Screen {
  vec3 center;
  vec3 right;
  vec3 facing;
  vec2 halfSize;
  vec3 color;
};
uniform Screen uScreens[4];
uniform vec3 uEye;
varying vec3 vPosition;

/** Light of a screen that a ray from the desk hits. The further away, the softer the picture. */
vec3 mirrored(Screen screen, vec3 ray) {
  float slope = dot(ray, screen.facing);
  if (slope > -0.02) return vec3(0.0);
  float reach = dot(screen.center - vPosition, screen.facing) / slope;
  if (reach < 0.0) return vec3(0.0);
  vec3 hit = vPosition + ray * reach - screen.center;
  vec2 onScreen = abs(vec2(dot(hit, screen.right), hit.y)) / screen.halfSize;
  float blur = 0.10 + reach * 0.75;
  vec2 inside = 1.0 - smoothstep(1.0 - blur, 1.0 + blur, onScreen);
  return screen.color * inside.x * inside.y / (1.0 + reach * 0.9);
}

void main() {
  float grain = valueNoise2d(vPosition.xz * vec2(9.0, 120.0));
  float wear = valueNoise2d(vPosition.xz * vec2(3.0, 4.0));
  vec3 normal = normalize(vec3((grain - 0.5) * 0.035, 1.0, (wear - 0.5) * 0.05));
  vec3 toEye = normalize(uEye - vPosition);
  vec3 ray = reflect(-toEye, normal);
  float fresnel = 0.03 + 0.97 * pow(1.0 - clamp(toEye.y, 0.0, 1.0), 5.0);

  vec3 color = vec3(0.0);
  for (int i = 0; i < 4; i++) color += mirrored(uScreens[i], ray);
  color *= fresnel * 2.1 * (0.45 + 0.85 * wear) * (0.75 + 0.5 * grain);
  gl_FragColor = vec4(color, 1.0);
}
