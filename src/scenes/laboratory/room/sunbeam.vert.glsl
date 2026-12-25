/** left, bottom, right, top */
uniform vec4 uWindow;
uniform vec3 uSun;
/** where the beam starts and ends */
uniform vec2 uDepths;
varying vec3 vPosition;

/** The beam gets wider with the distance from the sun. */
void main() {
  vec2 inWindow = mix(uWindow.xy, uWindow.zw, position.xy);
  float z = mix(uDepths.x, uDepths.y, position.z);
  float widening = (z - uSun.z) / (uDepths.x - uSun.z);
  vPosition = vec3(uSun.xy + (inWindow - uSun.xy) * widening, z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
