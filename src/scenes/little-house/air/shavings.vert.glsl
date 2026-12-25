#include <off_screen>

/** where it starts in xyz; in w when it falls, as a place in the scene, or -1 if it lies there */
attribute vec4 aStart;
/** how it flies to the side, up and to the front; in w the height at which it comes to rest */
attribute vec4 aDrift;
/** tightness 0..1, turn in radians, length and half of the width in metres */
attribute vec4 aCurl;
uniform float uFilmTime, uTime;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vGrain;

vec2 rotate(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

void main() {
  bool lies = aStart.w < 0.0;
  // 1 = the time in which it would fall about half a metre
  float age = lies ? 1e3 : (uFilmTime - aStart.w) / 0.075;
  if (age < 0.0) {
    gl_Position = OFF_SCREEN;
    return;
  }

  vec3 center = aStart.xyz;
  float atRest = 1.0;
  if (!lies) {
    center.xz += aDrift.xz * 1.5 * (1.0 - exp(-min(age, 3.0) * 0.9));
    float height = center.y + aDrift.y * age * 0.7 - 0.62 * age * age;
    atRest = smoothstep(0.0, 0.06, aDrift.w + 0.02 - height);
    center.y = max(height, aDrift.w);
  }

  // a ribbon with a curvature that breathes; a fresh one is tighter and uncoils on its way
  float breath = 1.0 + 0.10 * sin(uTime * 0.7 + aCurl.y * 3.0) * (lies ? 1.0 : 0.35);
  float curvature = mix(30.0, 85.0, aCurl.x * aCurl.x) * breath
    * mix(1.25, 0.92, smoothstep(0.0, 1.4, age));
  float grown = smoothstep(0.0, 0.10, age);
  float metres = aCurl.z * grown;
  float along = position.y - 0.5;
  float angle = along * metres * curvature * (1.0 + 0.35 * position.y);
  vec3 ribbon = vec3(
    position.x * aCurl.w * 2.0 * grown + along * 0.035,
    (1.0 - cos(angle)) / curvature,
    sin(angle) / curvature
  );
  vec3 facing = vec3(0.0, cos(angle), -sin(angle));

  // it tumbles until it rests
  float inAir = 1.0 - atRest;
  float tumble = (inAir * (age * 3.0 + aCurl.y) + aCurl.y) * inAir;
  ribbon.yz = rotate(ribbon.yz, tumble);
  facing.yz = rotate(facing.yz, tumble);
  float spin = aCurl.y + age * inAir * 2.0;
  ribbon.zx = rotate(ribbon.zx, spin);
  facing.zx = rotate(facing.zx, spin);

  vPosition = center + ribbon;
  vNormal = facing;
  vGrain = vec2(position.x * 22.0, position.y * metres * 24.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
