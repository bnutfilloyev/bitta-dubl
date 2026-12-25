uniform vec4 uWindow;
uniform vec3 uSunDirection;
varying vec3 vPosition;

/** The box starts in the window and is sheared along the light. */
void main() {
  vPosition = vec3(uWindow.xy + position.xy * uWindow.w, uWindow.z)
    + uSunDirection * position.z * LENGTH;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
