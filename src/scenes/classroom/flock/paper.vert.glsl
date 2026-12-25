/** x: 1 = red, 0 = white. y: 0..1, another number for each plane */
attribute vec2 aPaper;
/** in set space */
varying vec3 vPoint, vNormal;
/** on the plane itself, which is one metre long */
varying vec3 vOnPlane;
varying vec2 vPaper;

void main() {
  vOnPlane = position;
  vPaper = aPaper;
  vec4 point = instanceMatrix * vec4(position, 1.0);
  vPoint = point.xyz;
  vNormal = mat3(instanceMatrix) * normal;
  gl_Position = projectionMatrix * modelViewMatrix * point;
}
