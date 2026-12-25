#include <film_frame>
#include <value_noise_2d>
uniform sampler3D uNoise;
uniform vec3 uEye, uBoxCenter, uBoxSize;
uniform vec3 uPotionColor, uSparkleColor;
uniform float uTime, uPresence, uPink;
varying vec3 vPosition;

/** Extinction per metre and light of the vapour. Each kind of vapour brings its own. */
void vapourAt(vec3 point, out float extinction, out vec3 light);

/** The vapour thins out towards the walls of its box, or they would show. */
float awayFromWalls(vec3 point) {
  vec3 offset = abs(point - uBoxCenter) / uBoxSize * 2.0;
  return 1.0 - smoothstep(0.86, 1.0, max(offset.x, max(offset.y, offset.z)));
}

/** Where the ray enters and leaves the box. */
vec2 crossBox(vec3 ray) {
  // keeps the division away from zero
  vec3 inverse = 1.0 / (ray + sign(ray) * 1e-5 + 1e-6);
  vec3 middle = (uBoxCenter - uEye) * inverse;
  vec3 reach = abs(inverse) * uBoxSize * 0.5;
  vec3 near = middle - reach;
  vec3 far = middle + reach;
  return vec2(max(max(near.x, near.y), max(near.z, 0.0)), min(far.x, min(far.y, far.z)));
}

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec2 ends = crossBox(ray);
  if (ends.y <= ends.x) discard;

  float stride = (ends.y - ends.x) / float(STEPS);
  float along = ends.x + stride * hash12(gl_FragCoord.xy + filmFrame(uTime) * 1.7);
  vec3 collected = vec3(0.0);
  float clearness = 1.0;
  for (int i = 0; i < STEPS && clearness >= 0.03; i++) {
    float extinction;
    vec3 light;
    vapourAt(uEye + ray * along, extinction, light);
    float kept = exp(-extinction * stride);
    collected += clearness * (1.0 - kept) * light;
    clearness *= kept;
    along += stride;
  }
  float alpha = clamp((1.0 - clearness) * uPresence, 0.0, 1.0);
  gl_FragColor = vec4(max(collected * uPresence, 0.0), alpha);
}
