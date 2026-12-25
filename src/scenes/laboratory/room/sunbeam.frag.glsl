#include <film_frame>
#include <value_noise_2d>
/** Height of the horizontal glazing bar. */
const float CROSSBAR_Y = 2.14;

uniform sampler3D uNoise;
uniform vec3 uEye, uColor, uSun;
/** left, bottom, right, top */
uniform vec4 uWindow;
/** where the beam starts and ends */
uniform vec2 uDepths;
/** height and front edge of the bench */
uniform vec2 uBench;
uniform float uTime;
varying vec3 vPosition;

/** Where the ray enters and leaves the beam, whose four sides meet in the sun. */
vec2 crossBeam(vec3 ray) {
  vec3 fromSun = uEye - uSun;
  vec4 slopes = (uWindow - uSun.xyxy) / (uDepths.x - uSun.z);
  // how far inside each side the eye is, and how that changes along the ray
  vec4 inside = vec4(fromSun.xy - slopes.xy * fromSun.z, slopes.zw * fromSun.z - fromSun.xy);
  vec4 change = vec4(ray.xy - slopes.xy * ray.z, slopes.zw * ray.z - ray.xy);
  vec4 crossing = -inside / change;

  vec2 ends = (uDepths - uEye.z) / ray.z;
  float from = max(0.0, min(ends.x, ends.y));
  float to = max(ends.x, ends.y);
  for (int i = 0; i < 4; i++) {
    if (change[i] > 0.0) from = max(from, crossing[i]);
    else to = min(to, crossing[i]);
  }
  return vec2(from, to);
}

/** Sunlight that reaches a point, 0..1. */
float sunAt(vec3 p) {
  vec3 fromSun = p - uSun;
  vec2 throughWindow = uSun.xy + fromSun.xy * (uDepths.x - uSun.z) / max(fromSun.z, 0.05);
  vec2 edge = smoothstep(uWindow.xy, uWindow.xy + 0.05, throughWindow)
    * (1.0 - smoothstep(uWindow.zw - 0.05, uWindow.zw, throughWindow));
  float postX = (uWindow.x + uWindow.z) * 0.5;
  float bars = smoothstep(0.012, 0.045, abs(throughWindow.x - postX))
    * smoothstep(0.008, 0.035, abs(throughWindow.y - CROSSBAR_Y));
  float light = edge.x * edge.y * bars;
  if (p.y < uBench.x) {
    // under the bench there is light only where the ray has passed its front edge
    float atBenchHeight = (uSun.y - uBench.x) / max(uSun.y - p.y, 0.05);
    light *= step(uBench.y, uSun.z + fromSun.z * atBenchHeight);
  }
  return light;
}

float hazeAt(vec3 p) {
  float large = texture(
    uNoise, p * vec3(0.55, 0.8, 0.55) + vec3(uTime * 0.010, -uTime * 0.018, 0.0)
  ).r;
  float fine = texture(uNoise, p * 1.7 - vec3(0.0, uTime * 0.03, 0.0)).g;
  float along = (p.z - uDepths.x) / (uDepths.y - uDepths.x);
  float fade = (1.0 - smoothstep(0.35, 1.0, along)) * (1.0 - 0.35 * along);
  return (0.25 + 2.5 * large * fine) * fade;
}

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec2 ends = crossBeam(ray);
  float reach = ends.y - ends.x;
  // both walls of the beam are drawn, but the ray counts only once
  bool isFarWall = length(vPosition - uEye) > ends.x + 0.02 + reach * 0.02;
  if (reach <= 0.0 || isFarWall) discard;

  float stride = reach / float(STEPS);
  float along = ends.x + stride * hash12(gl_FragCoord.xy + filmFrame(uTime) * 1.3);
  float light = 0.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = uEye + ray * along;
    light += sunAt(p) * hazeAt(p);
    along += stride;
  }
  gl_FragColor = vec4(uColor * light * stride, 1.0);
}
