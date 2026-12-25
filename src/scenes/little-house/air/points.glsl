attribute float aSeed;
uniform float uTime, uAirLevel, uCanvasHeight;
varying vec3 vColor;

/** `size` is in pixels on a canvas that is 900 high, 3.4 metres from the lens. */
float pixelsAt(vec4 view, float size) {
  return size * uCanvasHeight / 900.0 * (3.4 / max(-view.z, 0.1));
}
