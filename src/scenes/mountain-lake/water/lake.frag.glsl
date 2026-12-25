#include <value_noise>
#include <mountain_lake_stage_light>
#include <mountain_lake_backdrop>

uniform sampler2D uPainting;
/** height of the ground around the water line, grey = at the water */
uniform sampler2D uShore;
uniform float uWindTime, uGust;
varying vec3 vPosition;

/** Height of the ripples. Three sizes run in different directions. */
float ripplesAt(vec2 ground) {
  float time = uWindTime;
  vec2 longDrift = vec2(-0.34, 0.16) * time;
  vec2 shortDrift = vec2(-0.62, -0.21) * time;
  vec2 fineDrift = vec2(-1.1, 0.35) * time;
  return 0.52 * valueNoise(vec3(ground * vec2(1.5, 3.4) + longDrift, time * 0.20))
    + 0.30 * valueNoise(vec3(ground * vec2(3.7, 8.4) + shortDrift, time * 0.33))
    + 0.18 * valueNoise(vec3(ground * vec2(9.0, 19.0) + fineDrift, time * 0.5));
}

/** Height of the ground above the water, in metres. The map is 16 m wide and begins at z = -6. */
float groundAt(vec2 ground) {
  vec2 onMap = vec2((ground.x + 8.0) / 16.0, 1.0 + (ground.y + 6.0) / 7.2);
  return (texture2D(uShore, onMap).r - 0.5) / 1.6;
}

vec3 waterNormal(vec2 ground, float depth) {
  const float STEP = 0.05;
  float height = ripplesAt(ground);
  float slopeX = ripplesAt(ground + vec2(STEP, 0.0)) - height;
  float slopeZ = ripplesAt(ground + vec2(0.0, STEP)) - height;
  float gust = 0.55 + 0.9 * valueNoise(
    vec3(ground.x * 0.45 - uWindTime * 0.25, ground.y * 0.7, uWindTime * 0.07)
  );
  float steepness = (0.030 + 0.022 * uGust) * gust * smoothstep(0.0, 0.25, depth + 0.06) / STEP;
  return normalize(vec3(-slopeX * steepness, 1.0, -slopeZ * steepness * 1.25));
}

/** What a ray from the water sees: mountains, sky above them, or the dark shore in its way. */
vec3 reflectionAlong(vec3 ray) {
  float reach = distanceToBackdrop(vPosition, ray, 3);
  float x = vPosition.x + ray.x * reach;
  float rise = ray.y * reach;
  float u = clamp(x / BACKDROP_WIDTH + 0.5, 0.004, 0.996);
  // a true mirror would show little more than the painted shore: rays that rise look higher up
  float nearHeight = heightOnBackdrop(WATER_LEVEL) + rise / BACKDROP_HEIGHT;
  float farHeight = 0.60 + rise / BACKDROP_HEIGHT * 0.62;
  vec3 shoreline = texture2D(uPainting, vec2(u, 1.0 - min(nearHeight, 0.99)), 1.0).rgb;
  vec3 mountains = texture2D(uPainting, vec2(u, 1.0 - min(farHeight, 0.985)), 1.3).rgb;
  vec3 sky = mix(vec3(0.170, 0.235, 0.440), vec3(0.105, 0.150, 0.300), smoothstep(5.0, 9.0, rise));
  vec3 color = mix(shoreline, mountains, smoothstep(0.02, 0.62, rise));
  color = mix(color, sky, smoothstep(0.93, 1.06, farHeight)) * vec3(0.27, 0.335, 0.415);
  color = lightBackdrop(color, x, farHeight);

  float hidden = 0.0;
  for (int i = 0; i < 4; i++) {
    float along = 0.22 + float(i) * 0.42;
    float above = groundAt(vPosition.xz + ray.xz * along) - ray.y * along;
    hidden = max(hidden, smoothstep(-0.015, 0.03, above));
  }
  return mix(color, vec3(0.034, 0.032, 0.034), hidden * 0.86) * uDaylight;
}

/** Glints of the sun, the headlights and two stage lamps on the ripples. */
vec3 glintsOn(vec3 normal, vec3 toEye) {
  vec3 toSun = normalize(vec3(-0.30, 0.085, -0.95));
  vec3 toHeadlights;
  vec3 headlights = headlightsAt(vPosition + vec3(0.0, 0.05, 0.0), toHeadlights);
  return vec3(1.0, 0.50, 0.34) * highlight(normal, toSun, toEye, 150.0) * uDawn * 0.62
    + headlights * (highlight(normal, toHeadlights, toEye, 90.0) * 0.55 + 0.010)
    + vec3(1.0, 0.62, 0.52) * highlight(normal, TO_ROSE_LAMP, toEye, 220.0) * 0.22
    + vec3(0.5, 0.66, 1.0) * highlight(normal, TO_BLUE_LAMP, toEye, 160.0) * 0.12;
}

void main() {
  vec2 ground = vPosition.xz;
  float time = uWindTime;
  float depth = -groundAt(ground);
  // small waves run up the shore and back
  float lapping = 0.010 * sin(time * 0.9 + ground.x * 2.3)
    + 0.008 * (valueNoise(vec3(ground * 7.0, time * 0.4)) - 0.5);
  float edge = depth + lapping;
  float alpha = smoothstep(0.0, 0.045, edge);
  if (alpha < 0.004) discard;

  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = waterNormal(ground, depth);
  vec3 ray = reflect(-toEye, normal);
  ray.y = max(abs(ray.y), 0.004);

  float facing = clamp(dot(toEye, normal), 0.0, 1.0);
  float fresnel = 0.10 + 0.90 * pow(max(1.0 - facing, 0.0), 3.0);
  vec3 body = vec3(0.0060, 0.0140, 0.0260)
    + vec3(0.010, 0.018, 0.022) * (1.0 - smoothstep(0.0, 0.22, depth));
  vec3 color = mix(body, reflectionAlong(ray), fresnel) + glintsOn(normal, toEye);

  // at the foot of the cloth the water melts into the painted lake
  float atBackdrop = 1.0 - smoothstep(0.0, 0.75, vPosition.z - backdropZ(ground.x));
  vec2 onPainting = vec2(ground.x / BACKDROP_WIDTH + 0.5, 1.0 - heightOnBackdrop(WATER_LEVEL));
  vec3 painted = texture2D(uPainting, onPainting).rgb * 0.40;
  painted = lightBackdrop(painted, ground.x, 0.15) * uDaylight;
  color = mix(color, painted, atBackdrop * 0.85);

  float foam = (1.0 - smoothstep(0.0, 0.016, abs(edge - 0.020)))
    * (0.4 + 0.8 * valueNoise(vec3(ground * 22.0, time * 0.6)));
  color += vec3(0.10, 0.12, 0.16) * foam * 0.55 * uDaylight;
  gl_FragColor = vec4(color * uFullPower, alpha * 0.985);
}
