uniform sampler2D uNoise;
uniform float uTime, uPower;
/** 1 = the warm, even light of the giant's own sand, 0 = dust with light and shade */
uniform float uWarmth;
varying vec2 vCorner;
varying float vTurn;
varying vec2 vSeed;
varying float vHeight;
varying float vAlpha;

void main() {
  vec2 uv = vCorner * 0.42 + vSeed * 3.7 + vec2(uTime * 0.010, -uTime * 0.016);
  vec4 large = texture2D(uNoise, uv);
  vec4 small = texture2D(uNoise, uv * 2.6 + large.rg * 0.10 + uTime * 0.012);
  float radius = length(vCorner) * 2.0;
  float density = (1.0 - smoothstep(0.15, 1.0, radius)) * 1.25
    + (large.r - 0.5) * 0.95 + (small.g - 0.5) * 0.42 - 0.42;
  float alpha = smoothstep(-0.08, 0.95, density) * (1.0 - smoothstep(0.55, 1.0, radius));

  // the lamp stays at the upper right, however the sprite is turned
  vec2 toLamp = vec2(
    cos(vTurn) * 0.75 + sin(vTurn) * 0.55,
    sin(vTurn) * -0.75 + cos(vTurn) * 0.55
  ) * 0.045;
  float towardsLamp = texture2D(uNoise, uv + toLamp).r;
  float light = 0.42 + (large.r - towardsLamp) * 2.3 + (small.g - 0.5) * 0.35
    + dot(vCorner, toLamp * 22.0) * 0.55;
  light = clamp(light, 0.0, 1.2);
  vec3 dust = mix(vec3(0.050, 0.030, 0.0075), vec3(0.37, 0.222, 0.044), light * light);
  vec3 sand = vec3(0.30, 0.168, 0.026) * (0.35 + light);

  // no hard line where the sprite cuts the ground
  float aboveGround = smoothstep(-0.02, 0.42, vHeight - 0.08);
  gl_FragColor = vec4(mix(dust, sand, uWarmth) * uPower * 0.82, alpha * vAlpha * aboveGround);
}
