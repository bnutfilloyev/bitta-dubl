uniform float uPower;
varying vec2 vUv;

void main() {
  vec2 fromMiddle = (vUv - 0.5) * vec2(2.2, 1.7);
  float hotspot = 0.52 + 0.48 * exp(-dot(fromMiddle, fromMiddle) * 2.4);
  vec2 fromSeam = abs(fract(vUv * vec2(10.0, 4.0)) - 0.5);
  float seams = 1.0 - 0.45 * smoothstep(0.462, 0.488, max(fromSeam.x, fromSeam.y));
  gl_FragColor = vec4(vec3(1.0, 0.95, 0.875) * hotspot * seams * 1.9 * uPower, 1.0);
}
