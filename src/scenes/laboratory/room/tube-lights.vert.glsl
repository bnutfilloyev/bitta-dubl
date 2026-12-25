/** Reach of the glare around the tube, in metres. */
const float REACH = 0.09;

attribute vec3 aFrom, aTo;
attribute float aNumber;
/** x: -1..1 along the tube, y: -1..1 across it */
varying vec2 vPlace;
flat varying float vNumber;

/** A strip along the tube that turns to the camera. */
void main() {
  vec4 view = modelViewMatrix * vec4(position.x < 0.0 ? aFrom : aTo, 1.0);
  vec3 along = normalize((modelViewMatrix * vec4(aTo - aFrom, 0.0)).xyz);
  vec3 toEye = normalize(-view.xyz);
  vec3 side = cross(along, toEye);
  side /= max(length(side), 1e-3);
  view.xyz += (along * position.x + side * position.y) * REACH;
  // in front of the tube, or half of the glare would be inside it
  view.xyz += toEye * 0.035;
  vPlace = position.xy;
  vNumber = aNumber;
  gl_Position = projectionMatrix * view;
}
