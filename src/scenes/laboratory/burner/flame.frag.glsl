/** From the burner to the floor of the flask, in metres. */
const float LENGTH = 0.138;

uniform sampler3D uNoise;
uniform float uTime, uHeat, uPresence;
varying vec2 vPlace;

void main() {
  float height = vPlace.y / LENGTH;
  float sway = texture(
    uNoise, vec3(vPlace.x * 3.2, vPlace.y * 3.0 - uTime * 0.85, uTime * 0.11)
  ).r - 0.5;
  float tremble = texture(uNoise, vec3(vPlace.x * 8.0, vPlace.y * 6.0 - uTime * 1.7, 0.3)).g - 0.5;
  float side = abs(vPlace.x + (sway * 0.030 + tremble * 0.010) * height);

  // the outer flame spreads out where it meets the flask
  float width = 0.0105 + 0.013 * smoothstep(0.0, 0.5, height) * (1.0 - 0.45 * height)
    + 0.085 * smoothstep(0.78, 1.02, height) * uHeat;
  float outer = (1.0 - smoothstep(width * 0.35, width, side)) * smoothstep(-0.02, 0.05, height)
    * (1.0 - smoothstep(0.94, 1.12, height + sway * 0.2));
  vec3 light = vec3(0.07, 0.16, 0.95) * outer * 0.62;
  light += vec3(0.75, 0.30, 0.10) * outer * smoothstep(0.45, 1.0, height) * (0.5 + sway) * 1.1;

  // a pale cone with a bright skin stands inside
  float coneHeight = 0.50 + sway * 0.12;
  if (height >= 0.0 && height < coneHeight) {
    float coneWidth = 0.0085 * (1.0 - height / coneHeight);
    float cone = 1.0 - smoothstep(coneWidth - 0.0006, coneWidth + 0.0022, side);
    float skin = exp(-abs(side - coneWidth) * 900.0);
    light += vec3(0.18, 0.62, 1.4) * (cone * 0.5 + skin * 1.1);
  }
  gl_FragColor = vec4(max(light, 0.0) * uHeat * uPresence * 1.15, 1.0);
}
