#include <laboratory_vapour_march>
uniform vec3 uMouth;
/** 0..1, how much runs down the glass, and how much rises */
uniform float uSpill, uColumn;
/** height of the column above the mouth, in metres */
uniform float uColumnTop;

/** Streams that run down the outside of the flask. `p` is measured from its mouth. */
float rivulets(vec3 p, float radius, float swirl, float cloud) {
  float glassRadius = p.y > -0.115 ? 0.057 : 0.057 + 0.392 * (-0.115 - p.y);
  float thickness = 0.012 + 0.030 * (1.0 - smoothstep(-0.4, 0.0, p.y));
  float offGlass = (radius - glassRadius - 0.010) / thickness;
  float around = atan(p.z, p.x);
  float streams = sin(around * 3.0 + p.y * 5.0 + swirl * 3.0) * 0.6
    + sin(around * 5.0 - p.y * 3.0) * 0.4;
  float front = -0.50 * uSpill;
  return exp(-offGlass * offGlass) * smoothstep(-0.25, 0.80, streams)
    * (1.0 - smoothstep(-0.03, 0.03, p.y)) * smoothstep(front - 0.02, front + 0.10, p.y)
    * smoothstep(0.36, 0.66, cloud) * 2.0 * uSpill;
}

/** Two strands that wind around each other on the way up to the heart. */
float column(vec3 p, float cloud) {
  float angle = p.y * 17.0 - uTime * 1.5;
  vec2 strand = vec2(sin(angle), cos(angle)) * 0.030 * clamp(p.y * 5.0, 0.0, 1.0);
  float width = 0.024 + 0.075 * clamp(p.y * 2.4, 0.0, 1.0);
  float ragged = (cloud - 0.5) * 0.09;
  float first = 1.0 - smoothstep(width * 0.1, width, length(p.xz - strand) + ragged);
  float second = 1.0 - smoothstep(width * 0.1, width, length(p.xz + strand) + ragged);
  float height = p.y + (cloud - 0.5) * 0.10;
  return (first + second) * (1.0 - smoothstep(uColumnTop - 0.12, uColumnTop, height)) * uColumn;
}

void vapourAt(vec3 point, out float extinction, out vec3 light) {
  extinction = 0.0;
  light = vec3(0.0);
  vec3 p = point - uMouth;
  float radius = length(p.xz);
  bool spills = p.y < 0.03 && radius < 0.29;
  bool rises = p.y > -0.03 && radius < 0.17;
  if (!spills && !rises) return;

  vec3 drift = vec3(uTime * 0.012, spills ? uTime * 0.10 : -uTime * 0.13, 0.0);
  vec2 large = texture(uNoise, p * vec3(2.2, 1.3, 2.2) + drift).rg;
  vec3 fineDrift = vec3(large.y * 0.4, spills ? uTime * 0.16 : -uTime * 0.24, uTime * 0.02);
  float fine = texture(uNoise, p * vec3(6.0, 4.0, 6.0) + fineDrift).g;
  float cloud = large.x * 0.60 + fine * 0.40;

  float density = 0.0;
  if (spills) density += rivulets(p, radius, large.y, cloud);
  if (rises) density += column(p, cloud);
  extinction = density * awayFromWalls(point) * 20.0;
  light = uPotionColor * (0.05 + 1.15 * cloud * cloud)
    + uSparkleColor * smoothstep(0.52, 0.80, cloud) * 0.55
    + vec3(0.012, 0.020, 0.020) * (1.0 - uPink);
}
