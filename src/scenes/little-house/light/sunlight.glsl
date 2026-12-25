#include <little_house_crossings>

/** middle of the window in xyz, half of its side in w */
uniform vec4 uWindow;
/** the bars of the window, black on white */
uniform sampler2D uGirih;
/** the way the light travels */
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
/** what stands in the light; the house has its own axes, with the origin on the bench */
uniform vec3 uBenchMin, uBenchMax, uStackMin, uStackMax;
uniform mat4 uSetToHouse;
/** 0..1, how much light they take */
uniform float uStackShade, uWallShade, uRoofShade;

vec3 pointInHouse(vec3 point) {
  return (uSetToHouse * vec4(point, 1.0)).xyz;
}

vec3 directionInHouse(vec3 direction) {
  return mat3(uSetToHouse) * direction;
}

/** 0 on a bar, 1 between them. `blur` is a share of the picture. */
float latticeAt(vec2 place, float blur) {
  float pixels = blur * float(textureSize(uGirih, 0).x);
  return smoothstep(0.10, 0.84, textureLod(uGirih, place, max(0.0, log2(pixels * 1.15))).r);
}

/** 1 inside of `low` and `high`, with edges as soft as `blur`. */
vec2 between(vec2 low, vec2 high, vec2 blur, vec2 place) {
  return smoothstep(low - blur, low + blur, place)
    * (1.0 - smoothstep(high - blur, high + blur, place));
}

/** The window as the sun throws it to a point of the set. It gets softer on its way. */
float girihAt(vec3 point, float softness) {
  float travelled = (point.z - uWindow.z) / uSunDirection.z;
  if (travelled < 0.02) return 0.0;
  vec2 inWindow = point.xy - uSunDirection.xy * travelled - uWindow.xy;
  vec2 place = inWindow / (2.0 * uWindow.w) + 0.5;
  float blur = 0.0016 + travelled * 0.0021 * softness;
  vec2 frame = between(vec2(0.0), vec2(1.0), vec2(blur), place);
  if (frame.x * frame.y < 0.002) return 0.0;
  return frame.x * frame.y * latticeAt(place, blur);
}

/** What the bench, the boards on it and the house let through to a point, 0..1. */
float openToSun(vec3 point) {
  vec3 toSun = -uSunDirection;
  vec3 margin = vec3(0.05, 0.0, 0.02);
  float open = 1.0 - smoothstep(0.0, 0.05, metresInside(
    point + toSun * 0.012, toSun, uBenchMin + margin, uBenchMax - margin
  ));
  if (uStackShade > 0.01) {
    float inStack = metresInside(point + toSun * 0.02, toSun, uStackMin, uStackMax);
    open *= 1.0 - uStackShade * smoothstep(0.0, 0.10, inStack);
  }
  if (uWallShade + uRoofShade > 0.01) {
    vec3 ray = directionInHouse(toSun);
    vec3 start = pointInHouse(point) + ray * 0.02;
    float inWalls = metresInside(start, ray, vec3(-0.47, 0.03, -0.35), vec3(0.47, 0.44, 0.34));
    float inRoof = metresInside(start, ray, vec3(-0.56, 0.47, -0.36), vec3(0.56, 0.62, 0.35));
    open *= 1.0 - uWallShade * 0.82 * smoothstep(0.0, 0.16, inWalls);
    open *= 1.0 - uRoofShade * 0.95 * smoothstep(0.0, 0.12, inRoof);
  }
  return open;
}

float sunAt(vec3 point) {
  return girihAt(point, 1.0) * openToSun(point);
}
