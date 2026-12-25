/** number of the screen, and 1 for a picture tube */
attribute float aScreen;
attribute float aTube;
uniform mat4 uWorldToSet;
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;
varying float vTube;
flat varying int vScreen;

void main() {
  vUv = uv;
  vTube = aTube;
  vScreen = int(aScreen + 0.5);

  // the glass of a tube bulges out of its frame
  vec2 fromMiddle = position.xy * 2.0;
  vec2 arch = 1.0 - fromMiddle * fromMiddle;
  float bulge = aTube * 0.030;
  vec3 shaped = position + vec3(0.0, 0.0, bulge * (arch.x * arch.y - 0.35));
  vec3 slope = normalize(vec3(6.0 * bulge * fromMiddle * arch.yx, 1.0));

  mat4 toWorld = modelMatrix * instanceMatrix;
  vec4 world = toWorld * vec4(shaped, 1.0);
  vPosition = (uWorldToSet * world).xyz;
  vNormal = mat3(uWorldToSet) * mat3(toWorld) * vec3(slope.xy * 0.8, slope.z);
  gl_Position = projectionMatrix * viewMatrix * world;
}
