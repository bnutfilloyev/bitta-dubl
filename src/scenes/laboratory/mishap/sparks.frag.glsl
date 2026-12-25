#include <laboratory_bubble>
uniform vec3 uPotionColor, uSparkleColor;
uniform float uIntensity, uPresence, uPink, uBlush;
varying float vBrightness, vIsBubble, vSeed;

vec3 sparkLight() {
  float disc = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
  vec3 color = mix(uPotionColor, uSparkleColor, 0.35 + 0.65 * vSeed);
  color = mix(color, vec3(1.0, 0.16, 0.42), uBlush * (1.0 - uPink) * 0.9);
  // a few are orange after the mishap
  color = mix(color, vec3(1.0, 0.55, 0.18), step(0.86, vSeed) * uPink * 0.8);
  return color * disc * disc * 1.25;
}

/** A soap bubble with all colours of the rainbow. */
vec3 bubbleLight() {
  vec3 bubble = bubbleAt(gl_PointCoord);
  float film = vSeed * 2.0 + (gl_PointCoord.y - 0.5) * 0.9;
  vec3 rainbow = 0.6 + 0.4 * cos(6.283 * (film + vec3(0.0, 0.33, 0.6)));
  return (uSparkleColor * 0.55 + rainbow * 0.45)
    * (bubble.x * 0.55 + bubble.y * 0.8 + bubble.z * 0.035);
}

void main() {
  vec3 light = sparkLight();
  if (vIsBubble > 0.5) light = mix(light, bubbleLight(), uPink);
  gl_FragColor = vec4(light * vBrightness * uIntensity * uPresence, 1.0);
}
