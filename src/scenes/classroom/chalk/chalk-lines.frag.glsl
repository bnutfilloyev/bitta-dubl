#include <value_noise>

uniform float uDrawn, uAirborne, uCrumbled, uBrightness;

varying float vSide, vAlong, vFromEnd, vDrawnAt, vIsYellow, vIsAdded;
varying float vDistance;

const vec3 WHITE = vec3(1.0, 0.95, 0.86);
const vec3 YELLOW = vec3(1.0, 0.66, 0.10);
/** where the chalk ends on the way from the middle to the edge, the halo fills the rest */
const float CHALK_EDGE = 0.37;

/** In the air the lines break up into dashes. Those that were not painted get shorter ones. */
float dashes() {
  float period = mix(0.27, 0.075, vIsAdded);
  float filled = mix(0.89, 0.50, vIsAdded);
  float place = fract(vAlong / period);
  float dash = smoothstep(0.0, 0.012 / period, place)
    * (1.0 - smoothstep(filled - 0.006 / period, filled + 0.006 / period, place));
  return mix(1.0, dash, uAirborne);
}

/** Chalk falls off grain by grain. */
float remains(float grain) {
  if (uCrumbled <= 0.001) return 1.0;
  float strength = grain * 0.75 + 0.25 * valueNoise(vec3(vAlong * 7.0, 1.0, 5.0));
  return smoothstep(uCrumbled * 1.25 - 0.25, uCrumbled * 1.25, strength);
}

void main() {
  bool isPainted = vIsAdded < 0.5;
  if (isPainted && vDrawnAt > uDrawn) discard;

  float fromMiddle = abs(vSide);
  float grain = valueNoise(vec3(vAlong * 150.0, vSide * 5.0, 3.0)) * 0.55
    + valueNoise(vec3(vAlong * 420.0, vSide * 13.0, 9.0)) * 0.45;
  float raggedness = valueNoise(vec3(vAlong * 60.0, vSide > 0.0 ? 1.0 : 7.0, 2.0)) - 0.5;
  float edge = CHALK_EDGE + 0.13 * raggedness;
  float line = (1.0 - smoothstep(edge - 0.07, edge, fromMiddle))
    * smoothstep(0.20, 0.46, grain + 0.16 * (1.0 - fromMiddle / CHALK_EDGE))
    * smoothstep(0.0, 0.006, vFromEnd);
  float halo = exp(-fromMiddle * fromMiddle * 7.0) * (1.0 - smoothstep(0.75, 1.0, fromMiddle));

  float visible = dashes() * mix(1.0, uAirborne * 0.42, vIsAdded) * remains(grain)
    * smoothstep(0.18, 0.6, vDistance);
  line *= visible;
  halo *= visible;

  // while it is drawn, the place where the chalk is now shines brightest
  float tip = exp(-max(uDrawn - vDrawnAt, 0.0) * 60.0) * step(uDrawn, 0.9995);
  vec3 light = mix(WHITE, YELLOW, vIsYellow) * uBrightness
    * (line * (1.55 + 2.2 * tip) + halo * (0.13 + 0.5 * tip));
  float cover = (line * 0.92 + halo * 0.34 * uAirborne) * min(uBrightness, 1.0);
  gl_FragColor = vec4(light, clamp(cover, 0.0, 1.0));
}
