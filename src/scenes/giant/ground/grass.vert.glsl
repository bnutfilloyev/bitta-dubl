#include <giant_haze>
/**
 * The file packs a blade into eight 16-bit numbers, each with a scale of its own.
 * Here: x, y, z of the root and the direction in which the blade leans.
 */
attribute vec4 aRoot;
/** height, how far it leans, width, light of the key lamp */
attribute vec4 aBlade;
uniform sampler2D uNoise;
uniform vec3 uEye;
uniform float uTime, uPower, uGust;
/** in pixels */
uniform float uCanvasHeight;
varying vec3 vColor;

vec3 colorOfBlade(float random) {
  vec3 color = mix(vec3(0.36, 0.25, 0.065), vec3(0.66, 0.50, 0.15), random);
  return mix(color, vec3(0.30, 0.235, 0.055), step(0.78, fract(random * 7.7)));
}

void main() {
  vec3 root = aRoot.xyz / 2600.0;
  float yaw = aRoot.w / 32000.0 * 6.2832;
  float height = aBlade.x / 60000.0;
  float leaning = aBlade.y / 30000.0;
  float width = aBlade.z / 2000000.0;
  float keyLight = aBlade.w / 16000.0;
  float random = fract(aRoot.w * 0.0137 + aBlade.y * 0.0071);

  float up = position.y;
  float wind = texture2D(uNoise, root.xz * vec2(0.07, 0.10) - vec2(uTime * 0.10, 0.0)).r;
  float tremble = sin(uTime * (5.0 + 4.0 * random) + random * 40.0) * (0.4 + wind);
  float push = 0.18 + wind * (0.55 + 0.75 * uGust) + 0.10 * tremble;
  vec3 lean = vec3(cos(yaw), 0.0, -sin(yaw)) * leaning * 0.75 + vec3(push, 0.0, 0.12 * push);
  // the more it leans, the lower is its tip
  float rise = up * (1.0 - 0.24 * length(lean) * up);
  vec3 blade = root + height * (lean * up * up + vec3(0.0, rise, 0.0));

  float distance = -(modelViewMatrix * vec4(blade, 1.0)).z;
  float pixel = distance * 2.0 / (projectionMatrix[1][1] * uCanvasHeight);
  blade += vec3(-sin(yaw), 0.0, -cos(yaw)) * position.x * max(width, pixel * 0.62);

  float towardsSky = dot(normalize(blade - uEye), vec3(0.35, 0.25, -0.9));
  float shining = pow(clamp(towardsSky, 0.0, 1.0), 3.0);
  vec3 light = vec3(2.4, 1.78, 0.78) * keyLight * (0.35 + 0.65 * up)
    + vec3(0.66, 0.54, 0.14) * (0.10 + 0.55 * shining) * up
    + vec3(0.066, 0.055, 0.020);
  vec3 color = colorOfBlade(random) * light * mix(0.22, 1.0, up);
  vColor = max(haze(color, distance) * uPower, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(blade, 1.0);
}
