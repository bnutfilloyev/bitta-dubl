const float CORNER = 0.17;

uniform float uLevel;
varying vec2 vOffset;

void main() {
  vec2 d = abs(vOffset) - 0.5 + CORNER;
  float outside = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - CORNER;
  float level = uLevel * (1.0 - smoothstep(-0.03, 0.02, outside));
  gl_FragColor = vec4(vec3(1.0, 0.80, 0.52) * level, 1.0);
}
