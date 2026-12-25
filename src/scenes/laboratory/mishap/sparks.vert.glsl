/** Four random numbers. The second and the third also decide what becomes of the spark. */
attribute vec4 aSeed;
uniform vec3 uMouth, uHeart, uDress;
/** uFilmTime is the place in the scene, uFlight runs from 0 to 1 between the burst and its end */
uniform float uTime, uFilmTime, uFlight, uHeartSize, uCanvasHeight;
varying float vBrightness, vIsBubble, vSeed;

/** Out of the flask, once around the column, and to a place in the heart. */
vec3 riseToHeart(float risen) {
  vec3 tremble = vec3(
    sin(uTime * 0.9 + aSeed.y * 50.0),
    cos(uTime * 0.8 + aSeed.z * 50.0),
    sin(uTime * 0.7 + aSeed.w * 50.0)
  ) * 0.007;
  vec3 inHeart = uHeart + position * uHeartSize + tremble;
  float angle = risen * 5.5 + aSeed.y * 6.283 + uTime * 0.2;
  float detour = 0.13 * sin(3.1416 * risen) * (0.05 + 1.1 * aSeed.z * aSeed.w);
  return mix(uMouth, inHeart, risen * risen * (3.0 - 2.0 * risen))
    + vec3(cos(angle), 0.25, sin(angle)) * detour;
}

/** The burst throws the spark outwards, then it drifts to the right. */
vec3 flyApart(bool isBubble) {
  float t = uFlight;
  vec3 direction = normalize(position + vec3(0.001, 0.12, 0.002) + (aSeed.xyz - 0.5) * 0.9);
  float speed = (0.22 + 1.15 * aSeed.w * aSeed.w) * (isBubble ? 0.55 : 1.0);
  vec3 way = direction * speed * (1.0 - exp(-t * (9.0 + aSeed.w * 8.0)));
  float drift = (t * t * (1.6 + 3.6 * aSeed.z) + t * 0.55) * (isBubble ? 1.75 : 0.55);
  way += vec3(1.0, 0.02, 0.34 + 0.5 * aSeed.x) * drift;
  if (isBubble) {
    way.y += t * (0.05 + 0.42 * aSeed.x) - 0.25 * t * t + 0.05 * sin(uTime * 1.3 + aSeed.x * 40.0);
    way.xz += vec2(sin(uTime * 0.9 + aSeed.w * 30.0), cos(uTime * 0.7 + aSeed.z * 30.0)) * 0.05 * t;
  } else {
    way.y -= t * t * (1.4 + 2.0 * aSeed.x) * 0.8;
  }
  return way;
}

/** A place on the way around the dress. The circles get narrower towards its shoulders. */
vec3 circleDress() {
  float height = aSeed.x;
  float angle = aSeed.w * 6.283 + height * 10.0 + uTime * 0.55 + uFlight * 7.0;
  float radius = 0.56 - 0.27 * height + 0.05 * sin(uTime + aSeed.w * 30.0);
  return uDress + vec3(cos(angle) * radius, 1.62 * height, sin(angle) * radius);
}

float brightnessOf(bool isBubble, bool goesToDress) {
  float t = uFlight;
  float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + aSeed.x * 5.0) + aSeed.y * 90.0);
  if (t <= 0.0) return twinkle;
  float justBurst = 1.0 + 3.0 * exp(-t * 22.0);
  if (isBubble) return 0.75 * justBurst;
  if (goesToDress) return twinkle * (0.70 + 2.3 * smoothstep(0.55, 0.92, t)) * justBurst;
  float goneOut = smoothstep(0.10 + 0.45 * aSeed.z, 0.28 + 0.62 * aSeed.z, t);
  return twinkle * (1.0 - goneOut) * justBurst;
}

void main() {
  bool isBubble = aSeed.y >= 0.970;
  bool goesToDress = !isBubble && aSeed.z >= 0.62;
  float start = 0.468 + aSeed.x * 0.150;
  float risen = smoothstep(start, start + 0.08, uFilmTime);

  vec3 place = riseToHeart(risen);
  if (uFlight > 0.0) {
    place += flyApart(isBubble);
    if (goesToDress) {
      float arrived = smoothstep(0.30 + 0.18 * aSeed.x, 0.72 + 0.20 * aSeed.x, uFlight);
      place = mix(place, circleDress(), arrived);
      place.y += sin(arrived * 3.1416) * 0.9;
    }
  }

  vec4 view = modelViewMatrix * vec4(place, 1.0);
  float size = 0.0011 + 0.0026 * aSeed.w * aSeed.w;
  if (isBubble) {
    size = mix(size, 0.005 + 0.030 * aSeed.w * aSeed.w * aSeed.w, smoothstep(0.0, 0.06, uFlight));
  }
  if (goesToDress) size *= 1.0 + 0.7 * smoothstep(0.5, 0.9, uFlight);
  float pixels = size * projectionMatrix[1][1] * uCanvasHeight / max(-view.z, 0.1);

  vBrightness = smoothstep(0.0, 0.12, risen) * brightnessOf(isBubble, goesToDress)
    * smoothstep(0.10, 0.5, -view.z)
    // a spark smaller than its point gets darker instead
    * min(1.0, pixels / 1.6);
  vIsBubble = isBubble ? 1.0 : 0.0;
  vSeed = aSeed.x;
  gl_PointSize = clamp(pixels, 1.6, 64.0);
  gl_Position = projectionMatrix * view;
}
