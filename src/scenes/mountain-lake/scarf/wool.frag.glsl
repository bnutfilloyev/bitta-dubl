#include <value_noise>
#include <mountain_lake_stage_light>
#include <mountain_lake_road>

uniform vec3 uCabLamp;
uniform float uOpacity, uWindTime;
varying vec3 vPosition, vNormal, vAlong, vAcross;
varying vec3 vOnCloth;
varying vec2 vFold;
#ifdef IS_REFLECTION
varying vec3 vDrawnAt;
#endif

/** What one pixel sees of the wool. */
struct Wool {
  vec3 normal;
  /** -1..1, the rows of the knitting and the threads that cross them */
  float ribs, threads;
  /** 0..1, woven bands near the ends, and the hem on both sides */
  float bands, hem;
};

float crumpleAt(vec2 point) {
  return valueNoise(vec3(point, 1.0)) + 0.5 * valueNoise(vec3(point * 2.3, 4.0));
}

float bandAt(float fromEnd, float middle, float halfWidth) {
  return 1.0 - smoothstep(0.0, 0.004, abs(fromEnd - middle) - halfWidth);
}

/** The fine relief fades out before it gets smaller than a pixel. `pixel` is its size in metres. */
Wool woolAt(float pixel, float isFringe) {
  float along = vOnCloth.x;
  float across = vOnCloth.y;
  Wool wool;
  float isNear = 1.0 - smoothstep(0.0005, 0.0016, pixel);
  wool.ribs = sin(across * 2100.0) * isNear;
  wool.threads = sin(along * 1500.0) * isNear;

  vec2 point = vec2(along * 7.0, across * 26.0);
  float crumple = crumpleAt(point);
  float slopeAlong = crumple - crumpleAt(point + vec2(0.25, 0.0));
  float slopeAcross = crumple - crumpleAt(point + vec2(0.0, 0.25));
  float relief = (1.0 - isFringe * 0.7) * (1.0 - smoothstep(0.0025, 0.0095, pixel));
  vec3 normal = vNormal / max(length(vNormal), 1e-4)
    + (vAlong * slopeAlong * 0.42 + vAcross * slopeAcross * 0.95) * relief
    + vAcross * wool.ribs * 0.10 + vAlong * wool.threads * 0.07;
  wool.normal = normal / max(length(normal), 1e-4);

  float fromEnd = min(abs(along - FREE_END), abs(along + SHORT_SIDE));
  wool.bands = clamp(
    bandAt(fromEnd, 0.055, 0.010) + bandAt(fromEnd, 0.090, 0.004) + bandAt(fromEnd, 0.125, 0.010),
    0.0, 1.0
  );
  wool.hem = (1.0 - smoothstep(0.008, 0.012, min(across, WIDTH - across))) * (1.0 - isFringe);
  return wool;
}

vec3 albedoOf(Wool wool, float isFringe) {
  float melange = 0.90 + 0.20 * valueNoise(vec3(vOnCloth.x * 3.0, vOnCloth.y * 140.0, 2.0));
  return vec3(0.40, 0.0060, 0.0105) * melange
    * (1.0 + 0.10 * wool.threads * wool.ribs)
    * (1.0 - 0.55 * wool.bands)
    * (1.0 - 0.22 * wool.hem)
    * (1.0 - 0.28 * 0.6 * isFringe);
}

/** How much light gets through: thin wool glows, every fold that lies double stays dark. */
float thinnessOf(Wool wool, vec2 fold, float isFringe) {
  float crest = clamp(0.5 + 0.5 * fold.x, 0.0, 1.0);
  float thin = mix(0.40 + 0.60 * crest, 0.04 + 0.96 * crest * crest, 0.45 + 0.55 * fold.y);
  float knitting = 0.80 + 0.20 * valueNoise(vec3(vOnCloth.x * 9.0, vOnCloth.y * 34.0, 7.0))
    + 0.22 * wool.ribs * wool.threads;
  return max(thin * (knitting - 0.38 * wool.bands * (1.0 - isFringe) - 0.30 * wool.hem), 0.0);
}

/** The headlights stand behind the cloth and make it glow. */
vec3 glowThrough(vec3 normal, float thinness) {
  vec3 toHeadlights;
  vec3 headlights = headlightsAt(vPosition, toHeadlights);
  headlights /= 1.0 + 0.62 * headlights.r;
  float facing = dot(normal, toHeadlights);
  float behind = 0.22 + 0.78 * clamp(-facing * 1.25, 0.0, 1.0);
  behind *= step(facing, 0.02) * 0.86 + 0.14;
  vec3 color = mix(
    vec3(0.50, 0.0040, 0.0030), vec3(0.86, 0.040, 0.010), smoothstep(0.45, 1.1, thinness)
  );
  return headlights * behind * thinness * color;
}

/** The lamp in the cab catches the scarf as it flies past the windscreen. */
vec3 cabLightOn(vec3 normal, vec3 albedo, float thinness) {
  vec3 toLamp = uCabLamp - vPosition;
  float distanceSquared = dot(toLamp, toLamp);
  float facing = dot(normal, toLamp / sqrt(distanceSquared + 1e-4));
  return vec3(1.0, 0.60, 0.30) * uCabLight * 2.6 / (1.0 + distanceSquared * 0.9)
    * (albedo * max(facing, 0.0) + vec3(0.30, 0.010, 0.004) * max(-facing, 0.0) * thinness);
}

#ifdef IS_REFLECTION
/** The road mirrors well only where water stands on it. */
float roadMirrorsAt(vec2 ground) {
  float across = acrossRoad(ground);
  float puddle = smoothstep(0.47, 0.62, hollowAt(ground) + rutAt(across) * 0.12);
  float damp = 0.07 + 0.12 * valueNoise(vec3(ground * 7.0, 1.0));
  float ripples = 0.55
    + 0.45 * valueNoise(vec3(ground.x * 3.0, ground.y * 30.0, uWindTime * 0.5));
  return (1.0 - smoothstep(1.10, 1.40, abs(across))) * mix(damp, 0.50, puddle) * ripples;
}
#endif

void main() {
  float alpha = uOpacity;
  float power = uFullPower;
#ifdef IS_REFLECTION
  float mirrored = roadMirrorsAt(vDrawnAt.xz);
  if (mirrored < 0.01) discard;
  alpha *= mirrored;
  power *= 0.62;
#endif

  // between the samples of MSAA the varyings can run out of their range
  vec2 fold = clamp(vFold, vec2(-1.0, 0.0), vec2(1.0));
  float isFringe = step(0.5, vOnCloth.z);
  float pixel = max(length(fwidth(vOnCloth.xy)), 1e-5);
  vec3 toEye = normalize(uEye - vPosition);
  Wool wool = woolAt(pixel, isFringe);
  vec3 normal = dot(wool.normal, toEye) < 0.0 ? -wool.normal : wool.normal;
  vec3 albedo = albedoOf(wool, isFringe);

  vec3 translucence = vec3(0.40, 0.0050, 0.0050) * 0.34 * mix(1.0, 0.30, fold.y);
  vec3 color = lightMatter(
    Matter(albedo, translucence, 0.030), vPosition, normal, toEye, vec4(0.9, 0.80, 0.62, 0.9), 0.85
  );
  float inFold = mix(
    0.46 + 0.54 * smoothstep(-0.9, 0.75, fold.x),
    0.20 + 0.80 * smoothstep(-1.0, 0.8, fold.x),
    fold.y
  );
  color *= mix(1.0, inFold, 0.94 - 0.30 * smoothstep(0.004, 0.012, pixel));

  float thinness = thinnessOf(wool, fold, isFringe);
  color += glowThrough(normal, thinness) + cabLightOn(normal, albedo, thinness);
  float rim = pow(clamp(1.0 - abs(dot(normal, toEye)), 0.0, 1.0), 3.2);
  color += vec3(1.0, 0.13, 0.12) * albedo.r * rim * 0.14 * uDaylight;
  gl_FragColor = vec4(clamp(color, 0.0, 2.6) * power, alpha);
}
