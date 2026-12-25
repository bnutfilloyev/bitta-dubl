#include <off_screen>
/** four random numbers, 0..1 */
attribute vec4 aSeed;
/** a place in the set, w: 0 = it falls, 1 = it has landed there */
attribute vec4 aPlace;
uniform float uTime, uFilmTime, uLivePower, uSpotlight;
/** the paper is in the air between these heights, as shares of FALL_HEIGHT */
uniform float uBottom, uTop;
uniform vec3 uSpotlightTarget;
varying vec3 vColor;

/** in metres */
const float FALL_HEIGHT = 6.6;
const float TURN = 6.283;
const float QUARTER_TURN = 1.5708;

struct Piece {
  vec3 center;
  mat3 pose;
  /** 0 = it is not there */
  float size;
};

mat3 turnAround(vec3 axis, float angle) {
  float c = cos(angle);
  vec3 s = axis * sin(angle);
  vec3 a = axis * (1.0 - c);
  return mat3(
    a.x * axis.x + c, a.x * axis.y - s.z, a.z * axis.x + s.y,
    a.x * axis.y + s.z, a.y * axis.y + c, a.y * axis.z - s.x,
    a.z * axis.x - s.y, a.y * axis.z + s.x, a.z * axis.z + c
  );
}

Piece fallingPiece() {
  float fallen = fract(aSeed.x + uTime * (0.045 + 0.035 * aSeed.y) + uFilmTime * 2.2);
  float height = 1.0 - fallen;
  float swing = uTime * (1.2 + aSeed.z) + aSeed.w * 50.0;
  vec3 center = vec3(
    aPlace.x + sin(swing) * 0.22,
    FALL_HEIGHT * height,
    aPlace.z + cos(swing * 0.8) * 0.18
  );
  vec3 axis = normalize(vec3(aSeed.y - 0.5, aSeed.z - 0.45, aSeed.w - 0.5) + 0.001);
  float angle = uTime * (2.2 + aSeed.x * 3.0) + aSeed.z * 60.0 + uFilmTime * 30.0;
  float size = step(uBottom, height + aSeed.z * 0.08) * step(height, uTop + aSeed.z * 0.05)
    * smoothstep(0.0, 0.03, fallen) * (1.0 - smoothstep(0.985, 1.0, fallen));
  return Piece(center, turnAround(axis, angle), size);
}

Piece landedPiece() {
  // almost flat on the ground, turned any way
  vec3 axis = normalize(vec3(1.0, (aSeed.y - 0.5) * 0.14, (aSeed.z - 0.5) * 0.14));
  mat3 lying = turnAround(axis, QUARTER_TURN);
  mat3 turned = turnAround(vec3(0.0, 1.0, 0.0), aSeed.w * TURN);
  float landsAt = 0.60 + 0.26 * aSeed.x;
  return Piece(aPlace.xyz, turned * lying, smoothstep(landsAt, landsAt + 0.02, uFilmTime));
}

Piece pieceNow() {
  if (aPlace.w < 0.5) return fallingPiece();
  return landedPiece();
}

vec3 paperColor() {
  return aSeed.y < 0.62
    ? mix(vec3(0.02, 0.34, 0.09), vec3(0.10, 0.72, 0.22), aSeed.x)
    : mix(vec3(0.80, 0.48, 0.08), vec3(1.0, 0.72, 0.22), aSeed.x);
}

void main() {
  Piece piece = pieceNow();
  vec3 corner = piece.pose * (position * (0.017 + 0.011 * aSeed.w) * piece.size);
  vec3 facing = abs(piece.pose * vec3(0.0, 0.0, 1.0));

  float fromSpotlight = length(piece.center.xz - uSpotlightTarget.xz);
  float inSpotlight = (1.0 - smoothstep(0.5, 1.35, fromSpotlight)) * uSpotlight;
  float light = 0.16 + 0.50 * facing.y + 0.42 * facing.x + inSpotlight * (0.5 + 1.6 * facing.y);
  vColor = paperColor() * light * uLivePower;

  vec4 view = modelViewMatrix * vec4(piece.center + corner, 1.0);
  // a piece right in front of the lens would cover the picture
  float shown = piece.size * smoothstep(1.1, 1.9, -view.z);
  gl_Position = shown < 0.001 ? OFF_SCREEN : projectionMatrix * view;
}
