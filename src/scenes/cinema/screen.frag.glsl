#include <value_noise_2d>

uniform float uTime, uIntensity, uBurn;
uniform sampler2D uTitles;
varying vec2 vUv;

void main() {
  float frame = floor(uTime * 18.0);
  float radius = length((vUv - 0.5) * vec2(1.6, 1.0));

  // the print jumps a little in the gate
  vec2 weave = vec2(hash12(vec2(frame, 1.0)), hash12(vec2(frame, 2.0))) - 0.5;
  vec2 onPrint = vUv + weave * vec2(0.0016, 0.0030);
  float ink = smoothstep(0.42, 0.58, texture2D(uTitles, onPrint).r);

  // the letters burn into the picture from the middle, along a ragged glowing edge
  float ragged = 0.6 * valueNoise2d(onPrint * vec2(7.0, 3.6))
    + 0.28 * valueNoise2d(onPrint * vec2(19.0, 10.0) + 3.0)
    + 0.12 * valueNoise2d(onPrint * vec2(47.0, 24.0));
  float front = uBurn * 1.75 - 0.12 - radius * 0.62 - ragged * 0.75;
  float isBurning = step(0.001, uBurn) * (1.0 - step(0.999, uBurn));
  float ember = exp(-abs(front - 0.02) * 22.0) * isBurning;
  ink *= smoothstep(0.0, 0.06, front);

  float dirtFrame = floor(uTime * 7.0);
  float scratch = (1.0 - smoothstep(0.0, 0.0011, abs(vUv.x - hash12(vec2(dirtFrame, 9.0)))))
    * step(0.72, hash12(vec2(dirtFrame, 4.0))) * 0.5;
  vec2 spotCenter = vec2(hash12(vec2(frame, 5.0)), hash12(vec2(frame, 6.0)));
  float spot = (1.0 - smoothstep(0.004, 0.012, length((vUv - spotCenter) * vec2(2.0, 1.0))))
    * step(0.7, hash12(vec2(frame, 7.0)));

  float light = 0.62 - 0.34 * radius + 0.02 * hash12(vUv * 600.0 + frame);
  vec3 color = mix(vec3(1.0, 0.87, 0.68) * light, vec3(0.012, 0.010, 0.009), ink);
  color = mix(color, vec3(0.10, 0.035, 0.01), ember * 0.55);
  color += vec3(1.5, 0.52, 0.10) * ember * ember;
  color += scratch * vec3(0.5, 0.45, 0.35);
  color *= 1.0 - spot * 0.8;
  color *= 0.93 + 0.07 * hash12(vec2(frame, 3.0));
  gl_FragColor = vec4(color * uIntensity * 1.55, 1.0);
}
