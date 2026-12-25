#include <film_frame>
#include <value_noise_2d>
/** Longest way of a ray through the flask, in metres. */
const float REACH = 0.34;

uniform sampler3D uNoise;
uniform vec3 uEye, uFlask;
uniform float uTime, uPresence, uPink, uLevel, uBoil, uIntensity, uSwirl;
varying vec3 vPosition;
varying vec3 vNormal;

/** Inner radius of the flask: a rounded foot, a cone, a neck. */
float flaskRadius(float height) {
  return height < 0.042
    ? mix(0.143, 0.1605, smoothstep(0.010, 0.042, height))
    : max(0.0382, 0.1605 - 0.3918 * (height - 0.042));
}

/** Extinction per metre and light of the potion at a point above the floor of the flask. */
void potionAt(vec3 p, float radius, out float extinction, out vec3 light) {
  float angle = uSwirl + radius * 15.0 - p.y * 8.0;
  float c = cos(angle);
  float s = sin(angle);
  vec3 stirred = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
  vec2 clouds = texture(uNoise, stirred * vec3(2.5, 1.25, 2.5) + vec3(0.0, -uTime * 0.045, 0.0)).rg;
  vec3 fineOffset = vec3(clouds.x * 0.6, -uTime * 0.10, clouds.y * 0.5);
  float detail = texture(uNoise, stirred * vec3(6.4, 3.4, 6.4) + fineOffset).r;

  // threads run where the two noises are in balance
  float balance = clouds.x * 0.68 + detail * 0.32 - 0.5;
  float threads = exp(-balance * balance * 900.0) * smoothstep(0.40, 0.74, clouds.y + p.y * 0.25);
  float haze = smoothstep(0.50, 0.78, clouds.y * 0.6 + detail * 0.4);
  // the burner heats the middle of the floor, from there it rises
  float heat = exp(-radius * radius * 85.0) * exp(-p.y * 6.5);
  float upstream = exp(-radius * radius * 260.0) * (0.4 + detail);
  float dyed = smoothstep(0.0, 0.35, uPink * 1.45 - clouds.y * 0.9 - p.y * 0.3);

  extinction = 6.0 + 44.0 * threads + 14.0 * haze;
  light = mix(vec3(0.0004, 0.026, 0.007), vec3(0.060, 0.0012, 0.022), dyed);
  light += mix(vec3(0.006, 0.42, 0.050), vec3(0.62, 0.010, 0.17), dyed) * haze * 0.20;
  light += mix(vec3(0.018, 1.05, 0.060), vec3(1.3, 0.055, 0.32), dyed)
    * threads * (1.55 + uBoil + heat * 3.0);
  light += mix(vec3(0.30, 1.05, 0.06), vec3(1.25, 0.20, 0.18), dyed)
    * (heat * 0.85 + upstream * (0.08 + 0.30 * uBoil));
}

/** rgb: light collected along a ray, a: share of the light from behind that gets through. */
vec4 marchPotion(vec3 entry, vec3 ray, float level) {
  float stride = REACH / float(STEPS);
  float along = stride * hash12(gl_FragCoord.xy + filmFrame(uTime));
  vec3 collected = vec3(0.0);
  float clearness = 1.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = entry + ray * along;
    float radius = length(p.xz);
    bool isOutside = p.y < 0.010 || p.y > level + 0.002 || radius > flaskRadius(p.y) + 0.004;
    // the first point may lie in the wall
    if (isOutside && i > 0) break;
    float extinction;
    vec3 light;
    potionAt(p, radius, extinction, light);
    float kept = exp(-extinction * stride);
    collected += clearness * (1.0 - kept) * light;
    clearness *= kept;
    along += stride;
    if (clearness < 0.02) break;
  }
  return vec4(collected, clearness);
}

/** The surface seen from above: patches of foam. */
float foamOn(vec3 surface) {
  float patches = texture(uNoise, vec3(surface.xz * 9.0, uTime * 0.10)).g;
  return 0.10 + smoothstep(0.45, 0.8, patches) * (0.35 + uBoil);
}

/** The surface seen through the glass: a bright line along the wall, and froth below it. */
float frothAt(vec3 wall, float level) {
  float depth = wall.y - level;
  float line = exp(-abs(depth) * 420.0);
  float specks = texture(uNoise, wall * vec3(16.0, 22.0, 16.0) + vec3(0.0, -uTime * 0.25, 0.0)).r;
  float froth = smoothstep(-0.030 - 0.02 * uBoil, 0.0, depth) * smoothstep(0.42, 0.72, specks);
  return line * 0.34 + froth * (0.10 + 0.55 * uBoil);
}

void main() {
  vec3 ray = normalize(vPosition - uEye);
  vec3 normal = normalize(vNormal);
  // the far wall is hidden behind the potion
  if (dot(normal, ray) > 0.0) discard;

  vec3 entry = vPosition - uFlask;
  float ripple = 0.0035 * sin(uTime * 2.3 + entry.x * 30.0) * (0.4 + uBoil * 1.6);
  float level = uLevel + ripple;
  // a ray that meets the glass above the potion goes on down to its surface
  bool fromAbove = entry.y > level;
  if (fromAbove) {
    if (ray.y > -1e-3) discard;
    entry += ray * ((level - entry.y) / ray.y);
    if (length(entry.xz) > flaskRadius(level)) discard;
    normal = vec3(0.0, 1.0, 0.0);
  }

  vec3 refracted = refract(ray, normal, 0.75);
  if (dot(refracted, refracted) < 0.1) refracted = ray;
  vec4 march = marchPotion(entry, refracted, level);
  vec3 froth = mix(vec3(0.22, 1.0, 0.12), vec3(1.0, 0.24, 0.50), uPink);
  vec3 light = march.rgb + froth * (fromAbove ? foamOn(entry) : frothAt(entry, level));
  // the thick wall of the glass is dark towards its outline
  if (!fromAbove) light *= 1.0 - 0.86 * smoothstep(0.34, 0.96, 1.0 - abs(dot(normal, ray)));
  float alpha = clamp(1.0 - march.a * 0.80, 0.0, 1.0);
  gl_FragColor = vec4(max(light * uIntensity * uPresence, 0.0), alpha);
}
