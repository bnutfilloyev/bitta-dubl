#include <value_noise>
uniform sampler2D uNames;
varying vec2 vOnSheet;
varying vec3 vCloth;
/** the light of the painted cloth divided by that of the bare one */
varying vec3 vPaint;
/** 0..1, how much of the name is there */
varying float vPrinted;

void main() {
  if (vPrinted < 0.002) discard;
  float stencil = texture2D(uNames, vOnSheet).r;
  // the same letters, blurred
  float overspray = texture2D(uNames, vOnSheet, 4.2).r;
  float weave = valueNoise(vec3(vCloth.x * 88.0, vCloth.y * 38.0, vCloth.z * 9.0));
  float patches = valueNoise(vec3(vCloth.x * 7.0, vCloth.y * 4.0, vCloth.z * 5.0 + 2.0));
  float threads = valueNoise(vec3(vCloth.x * 230.0, vCloth.y * 98.0, vCloth.z));

  float ink = smoothstep(0.36, 0.62, stencil + (weave - 0.5) * 0.10)
    * mix(0.84, 1.0, smoothstep(0.12, 0.50, weave * 0.55 + patches * 0.6))
    * (0.94 + 0.06 * threads);

  // the paint runs in from the left with a ragged edge that glows for a moment
  float x = vCloth.x * 0.5 + 0.5 + (patches - 0.5) * 0.30 + (weave - 0.5) * 0.10;
  float front = vPrinted * 1.5 - 0.2;
  float covered = 1.0 - smoothstep(front - 0.22, front, x);
  float paint = clamp(ink * 0.98 + overspray * overspray * 0.06 * threads, 0.0, 1.0) * covered;
  float glow = exp(-abs(x - front + 0.10) * 22.0)
    * smoothstep(0.0, 0.10, vPrinted) * (1.0 - smoothstep(0.86, 1.0, vPrinted));

  // blended as light * (1 + color)
  vec3 color = (vPaint - 1.0) * paint
    + vec3(1.0, 0.86, 0.66) * glow * (0.25 + 0.9 * ink) * (0.6 + 0.8 * weave);
  gl_FragColor = vec4(color, 0.0);
}
