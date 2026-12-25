uniform float uPower, uLevel, uGrowth;
varying float vNear;
varying float vSide;
varying float vHeight;

void main() {
  float belowFront = uGrowth * 1.25 - 0.1 - vHeight;
  if (belowFront < 0.0) discard;
  float weld = uGrowth < 0.999 ? exp(-belowFront * 16.0) : 0.0;
  vec3 color = mix(vec3(0.03, 0.10, 0.13), vec3(0.30, 0.92, 1.05), vNear * vNear) * 0.85
    + vec3(1.4, 0.75, 0.25) * weld;
  float soft = 1.0 - abs(vSide) * 0.55;
  gl_FragColor = vec4(color * soft * uLevel * uPower * 0.75, 1.0);
}
