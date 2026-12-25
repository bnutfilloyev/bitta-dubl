#include <off_screen>

/** the wick of each candle in set space */
attribute vec3 aWick;
uniform float uBrightness[CANDLES];
varying vec2 vOffset;
varying float vBrightness;
varying float vCandle;

void main() {
  vCandle = float(gl_InstanceID);
  vBrightness = uBrightness[gl_InstanceID];
  vOffset = position.xy;
  vec4 view = modelViewMatrix * vec4(aWick, 1.0);
  view.xy += vOffset;
  view.z += 0.03;
  gl_Position = vBrightness > 0.002 ? projectionMatrix * view : OFF_SCREEN;
}
