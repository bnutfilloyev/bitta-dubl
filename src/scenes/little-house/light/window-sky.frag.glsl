uniform vec4 uWindow;
uniform vec3 uEye;
uniform vec3 uColor;
uniform float uPower;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  // the sheet is larger than the window and must not show beside the wall
  vec3 ray = vPosition - uEye;
  vec2 inWindow = uEye.xy + ray.xy * (uWindow.z - uEye.z) / min(ray.z, -1e-4) - uWindow.xy;
  if (max(abs(inWindow.x), abs(inWindow.y)) > uWindow.w * 1.12) discard;

  vec2 fromSun = vUv - vec2(0.62, 0.56);
  float haze = 0.62 + 0.75 * exp(-dot(fromSun, fromSun) * 9.0);
  gl_FragColor = vec4(uColor * uPower * haze, 1.0);
}
