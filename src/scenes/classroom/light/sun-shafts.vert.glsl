/** 1 on the sheets that leave their light to the others when it gets dark */
attribute float aIsFading;
uniform float uDarkness;
varying vec3 vPoint;
varying float vShare;

void main() {
  vShare = mix(1.0, 2.0 - 2.0 * aIsFading, uDarkness);
  vPoint = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
