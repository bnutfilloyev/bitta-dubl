attribute vec3 aFoot, aColor;
/** radius and height */
attribute vec2 aSize;
attribute float aSeed;
/** where the wave has to be to light this bottle, in metres from the flask */
attribute float aDistance;
uniform float uTime, uWaveRadius;
varying vec3 vNormalView, vToEye, vLight;
varying float vHeight;

void main() {
  vec4 view = modelViewMatrix * vec4(aFoot + position * aSize.xyx, 1.0);
  // almost upright, so that floor and shoulder do not shine like a lid
  vNormalView = normalize(normalMatrix * (normal * aSize.xyx * vec3(1.0, 0.05, 1.0)));
  vToEye = normalize(-view.xyz);
  vHeight = position.y;

  float passed = uWaveRadius - aDistance;
  float isLit = smoothstep(0.0, 0.30, passed);
  float flare = exp(-max(passed, 0.0) * 2.4) * isLit;
  float breath = 0.72 + 0.28 * sin(uTime * (0.7 + aSeed * 1.6) + aSeed * 40.0);
  vLight = aColor * (isLit * 0.85 * breath + flare * 2.6);
  gl_Position = projectionMatrix * view;
}
