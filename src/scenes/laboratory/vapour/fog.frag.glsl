uniform sampler3D uNoise;
uniform vec3 uPotionColor, uSparkleColor;
uniform float uTime, uPresence, uPink;
varying vec2 vPlace, vNoiseOffset;
varying float vNearFlask, vAboveBench, vOpacity;

void main() {
  float large = texture(
    uNoise, vec3(vPlace * vec2(0.34, 0.22) + vNoiseOffset, uTime * 0.035 + vNoiseOffset.y)
  ).r;
  float fine = texture(uNoise, vec3(vPlace * vec2(0.95, 0.6) + vNoiseOffset.yx, uTime * 0.06)).g;
  float cloud = large * 0.62 + fine * 0.38;

  float body = 1.0 - smoothstep(0.15, 1.0, length(vPlace) + (cloud - 0.5) * 1.1);
  float alpha = body * vOpacity * vAboveBench * 0.85;
  float fromAbove = 0.35 + 0.65 * smoothstep(-0.6, 0.8, vPlace.y + (cloud - 0.5) * 1.6);
  vec3 light = uPotionColor * (0.10 + 0.62 * vNearFlask);
  light += uSparkleColor * 0.20 * vNearFlask * vNearFlask;
  light += mix(vec3(0.030, 0.055, 0.055), vec3(0.075, 0.030, 0.085), uPink);
  light *= fromAbove * (0.6 + cloud * 0.8);
  gl_FragColor = vec4(light * alpha * uPresence, alpha * uPresence * 0.9);
}
