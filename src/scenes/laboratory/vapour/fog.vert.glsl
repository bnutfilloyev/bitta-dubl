attribute vec4 aSeed;
uniform vec3 uFlask, uMouth;
/** height and front edge of the bench */
uniform vec2 uBench;
/** the scroll position moves the fog as well */
uniform float uTime, uFilmTime, uAmount;
varying vec2 vPlace;
/** a different piece of the noise for every puff */
varying vec2 vNoiseOffset;
varying float vNearFlask, vAboveBench, vOpacity;

void main() {
  vPlace = position.xy;
  float age = fract(aSeed.x + uTime * 0.040 + uFilmTime * 2.2);
  float direction = aSeed.y * 6.2832 + sin(uTime * 0.13 + aSeed.z * 6.0) * 0.35;
  float slid = smoothstep(0.0, 0.20, age);
  float spreading = max(0.0, (age - 0.14) / 0.86);
  float radius = mix(0.045, 0.20, slid)
    + (1.0 - exp(-spreading * 2.3)) * (0.22 + 0.62 * aSeed.w);
  vec3 center = vec3(
    uFlask.x + cos(direction) * radius * 1.45,
    mix(uMouth.y, uBench.x + 0.035 + 0.02 * aSeed.z, slid * slid),
    uFlask.z + sin(direction) * radius * 0.95
  );
  float overEdge = max(0.0, center.z - uBench.y);
  center.y -= min(overEdge * overEdge * 7.0 + overEdge * 0.35, 0.80);

  float size = mix(0.035, 0.13 + 0.15 * aSeed.w, smoothstep(0.0, 0.55, age));
  vec2 halfSize = size * vec2(1.35, 0.72);
  vec4 view = modelViewMatrix * vec4(center, 1.0);
  view.xy += position.xy * halfSize;

  // the bench cuts the puffs off softly
  float aboveBench = center.y + position.y * halfSize.y - uBench.x;
  vAboveBench = overEdge > 0.002 ? 1.0 : smoothstep(-0.004, 0.055, aboveBench);
  vOpacity = uAmount * smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.62, 1.0, age))
    * smoothstep(0.25, 0.9, -view.z);
  vNearFlask = exp(-radius * radius * 7.0);
  vNoiseOffset = vec2(aSeed.y * 7.0, aSeed.z * 5.0);
  gl_Position = projectionMatrix * view;
}
