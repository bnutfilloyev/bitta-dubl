#include <mountain_lake_measures>
#include <mountain_lake_mirror>

const float TURN = 6.28318;

/** the center line, see CenterLine.data */
uniform sampler2D uLine;
/** 0 = tied to the trunk, 1 = loose */
uniform float uLoose;
/** the middle of the trunk at the knot, and the level direction from it to the knot */
uniform vec3 uTrunkMiddle, uTrunkFront;
uniform float uTrunkRadius;
uniform vec3 uEye;
uniform float uWindTime;
/** see clothShape */
attribute vec3 aStrand;
varying vec3 vPosition, vNormal, vAlong, vAcross;
/** metres along the cloth from the knot, metres across it, and 1 on the fringe */
varying vec3 vOnCloth;
/** x: -1 = in a fold, 1 = on its crest. y: how tightly the cloth is gathered, 0..1 */
varying vec2 vFold;
/** where the pixel lies: on the cloth, or on the road for the reflection */
varying vec3 vDrawnAt;

struct ClothPoint {
  vec3 position;
  vec2 fold;
};

/** A point of the cloth with all its folds and ripples. `across` runs from 0 to 1. */
ClothPoint clothAt(int index, float across) {
  vec4 place = texelFetch(uLine, ivec2(index, 0), 0);
  vec4 direction = texelFetch(uLine, ivec2(index, 1), 0);
  vec4 breadth = texelFetch(uLine, ivec2(index, 2), 0);
  vec3 normal = cross(direction.xyz, breadth.xyz);
  float width = place.w;
  float along = direction.w;
  float flutter = breadth.w;
  float time = uWindTime;
  float turn = across * TURN;
  float fromMiddle = across - 0.5;

  // what the cloth loses in width goes into pleats
  float gathered = sqrt(max(0.0, 1.0 - width * width / (WIDTH * WIDTH))) * (1.0 - 0.72 * uLoose);
  float pleats = 0.28 * sin(turn * 11.0 + along * 3.0) + 0.72 * sin(
    turn * 6.0 + 1.5 * sin(along * 2.1 + turn * 0.5) + 0.8 * sin(turn * 2.0 + 1.0)
  );
  float depth = 0.0215 * gathered * pleats * (0.55 + 0.45 * smoothstep(0.0, 0.16, abs(along)));

  // slow folds of two sizes wander over the cloth
  float phase = turn * 1.7 + 1.7 * sin(along * 1.7 - time * 0.62) + along * 1.1 + 0.5;
  float largeFolds = sin(phase + 0.6 * sin(phase));
  phase = turn * 4.1 + 2.1 * sin(along * 1.25 - time * 0.41 + 0.8) + along * 1.7;
  float smallFolds = sin(phase + 0.7 * sin(phase));
  // quick ripples run to the end, the edges flap and the whole cloth fills like a sail
  float ripples = sin(
    along * 5.4 + across * 4.4 - time * 3.5 + 1.3 * sin(across * 4.0 + time * 0.5)
  );
  float edge = pow(abs(fromMiddle) * 2.0, 3.0);
  float flapping = edge * sin(along * 13.0 - time * 7.0 + across * 3.0);
  float sail = fromMiddle * fromMiddle * sin(along * 2.4 - time * 1.5 + 0.6);
  depth += flutter * (
    0.040 * largeFolds + 0.0135 * smallFolds + 0.026 * ripples + 0.026 * flapping + 0.34 * sail
  );

  float drawnTogether = 0.014 * flutter * sin(along * 8.0 - time * 4.0 + across * 5.0);
  float crest = pleats * gathered
    + flutter * (0.45 * largeFolds + 0.40 * smallFolds + 0.30 * ripples);
  return ClothPoint(
    place.xyz + breadth.xyz * (fromMiddle * width + drawnTogether) + normal * depth,
    vec2(clamp(crest, -1.0, 1.0), gathered)
  );
}

/** Moves a point of the edge out along its strand of the fringe. */
void drawFringe(bool isFreeEnd) {
  float along = aStrand.x;
  float side = aStrand.y;
  float seed = aStrand.z;
  float outwards = isFreeEnd ? 1.0 : -1.0;
  float swing = sin(uWindTime * (3.1 + fract(seed * 0.37) * 2.0) + seed * 1.7);
  float sway = sin(uWindTime * (2.3 + fract(seed * 0.71) * 2.0) + seed * 2.9);
  float reach = 0.105 * (0.8 + 0.4 * fract(seed * 0.618)) * along;
  vec3 bend = vNormal * swing * 0.030
    + vAcross * (sway * 0.020 + (fract(seed * 0.53) - 0.5) * 0.02)
    + vec3(0.0, -0.022, 0.0);
  float halfWidth = 0.0046 * (1.0 - 0.55 * along) * (1.0 + 0.35 * sin(along * 20.0));
  vPosition += vAlong * outwards * reach + bend * along * along + vAcross * side * halfWidth;
  vOnCloth = vec3(vOnCloth.x + outwards * reach, vOnCloth.y, 1.0);
  vNormal = normalize(vNormal + vAcross * side * 0.5);
}

/** The short end hangs in front of the trunk and must not sink into it. */
vec3 keptOutOfTrunk(vec3 point) {
  vec2 fromTrunk = point.xz - uTrunkMiddle.xz;
  float beside = dot(fromTrunk, vec2(uTrunkFront.z, -uTrunkFront.x));
  float inFront = dot(fromTrunk, uTrunkFront.xz);
  float bark = sqrt(max(0.0, uTrunkRadius * uTrunkRadius - beside * beside));
  float isShortEnd = smoothstep(0.0, 0.03, -vOnCloth.x - LOOP);
  point += uTrunkFront * max(0.0, bark - inFront) * isShortEnd * (1.0 - uLoose);
  return point;
}

void main() {
  int index = int(position.x + 0.5);
  float across = position.y;
  ClothPoint point = clothAt(index, across);
  vec3 before = clothAt(max(index - 1, 0), across).position;
  vec3 after = clothAt(min(index + 1, SAMPLES - 1), across).position;
  vec3 left = clothAt(index, across - 0.012).position;
  vec3 right = clothAt(index, across + 0.012).position;

  vPosition = point.position;
  vFold = point.fold;
  vAlong = (after - before) / max(length(after - before), 1e-6);
  vAcross = (right - left) / max(length(right - left), 1e-6);
  vNormal = cross(vAlong, vAcross);
  vOnCloth = vec3(texelFetch(uLine, ivec2(index, 1), 0).w, across * WIDTH, 0.0);
  if (aStrand.y != 0.0) drawFringe(index > 0);
  vPosition = keptOutOfTrunk(vPosition);

  vDrawnAt = vPosition;
#ifdef IS_REFLECTION
  float road = 0.446 + ROAD_CLIMB * max(0.0, vPosition.x);
  vDrawnAt.y = 2.0 * road - vDrawnAt.y;
  vDrawnAt.x += 0.018 * sin(vDrawnAt.z * 23.0 + uWindTime * 1.3);
  vDrawnAt = projectedOnWater(vDrawnAt, road + 0.004, uEye);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vDrawnAt, 1.0);
}
