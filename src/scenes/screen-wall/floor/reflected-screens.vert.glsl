attribute float aScreen;
attribute float aTube;
uniform mat4 uWorldToSet;
/** a little beyond 0..1, so that ripples can push the edges outwards */
varying vec2 vUv;
varying vec3 vPosition;
flat varying int vScreen;

void main() {
  vUv = position.xy + 0.5;
  vScreen = int(aScreen + 0.5);
  // the edge of the glass, as in wall/screens.vert.glsl
  vec3 shaped = position - vec3(0.0, 0.0, aTube * 0.0105);
  vec4 world = modelMatrix * instanceMatrix * vec4(shaped, 1.0);
  vPosition = (uWorldToSet * world).xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
