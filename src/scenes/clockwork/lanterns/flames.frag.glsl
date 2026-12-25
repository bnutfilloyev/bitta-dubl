uniform float uTime;
varying vec2 vOffset;
varying float vBrightness;
varying float vCandle;

void main() {
  float size = min(vBrightness, 1.0);
  float sway = 0.10 * sin(uTime * 3.1 + vCandle * 4.0) + 0.06 * sin(uTime * 7.3 + vCandle * 9.0);
  vec2 point = vOffset - vec2(0.0, 0.012);
  float height = clamp(point.y / (0.082 * size + 0.004) + 0.28, 0.0, 1.0);
  point.x -= sway * max(point.y, 0.0) * 0.55;
  float width = 0.0135 * sqrt(height) * (1.0 - height) * 2.6;
  float flame = (1.0 - smoothstep(width * 0.45, width + 0.004, abs(point.x)))
    * step(0.001, height) * step(height, 0.999);

  float radius = length(vOffset * vec2(1.0, 0.94));
  float halo = 0.55 * exp(-radius * radius * 190.0)
    + 0.20 * exp(-radius * 10.0) * (1.0 - smoothstep(0.35, 0.75, radius));
  float flicker = 0.93 + 0.07 * sin(uTime * 11.0 + vCandle * 5.0) * sin(uTime * 6.3 + vCandle);
  vec3 color = vec3(7.0, 3.9, 1.35) * flame * size
    + vec3(1.0, 0.50, 0.16) * halo * vBrightness * 1.35;
  gl_FragColor = vec4(color * flicker, 1.0);
}
