uniform sampler2D uNoise;
uniform float uTime, uPower, uGust, uBlown, uLevel;
/** x and z of the place where the hand of the giant lies */
uniform vec2 uHand;
uniform float uHandShadow;
varying vec3 vPosition;
varying float vDistance;

const vec3 IN_SHADE = vec3(0.130, 0.088, 0.026);
const vec3 IN_LIGHT = vec3(0.98, 0.70, 0.25);

float streams(vec2 place) {
  float bend = texture2D(uNoise, place * vec2(0.045, 0.09) - vec2(uTime * 0.018, 0.0)).a - 0.5;
  vec2 uv = vec2(
    place.x * 0.10 - 0.095 * uTime - 0.05 * uBlown,
    place.y * 0.36 + bend * 0.50
  );
  float broad = texture2D(uNoise, uv).g;
  float fine = texture2D(uNoise, uv * vec2(2.3, 1.9) - vec2(uTime * 0.10, 0.3)).g;
  float patches = texture2D(uNoise, place * vec2(0.05, 0.10) - vec2(uTime * 0.030, 0.2)).r;
  return smoothstep(0.34, 1.02, broad * 0.62 + fine * 0.48)
    * smoothstep(0.36, 0.78, patches + 0.14 * uGust);
}

void main() {
  vec2 place = vPosition.xz;
  float inside = (1.0 - smoothstep(5.6, 7.3, abs(place.x)))
    * (1.0 - smoothstep(-2.2, -1.1, place.y))
    * smoothstep(-12.4, -11.0, place.y)
    * smoothstep(0.02, 0.07, vPosition.y);
  // the key lamp lights the middle of the set, the right edge lies behind it
  float beforeLamp = 1.0 - smoothstep(1.8, 5.4, place.x);
  float light = smoothstep(-7.0, 1.5, place.x + 0.2 * place.y + 1.0)
    * (0.35 + 0.65 * (1.0 - smoothstep(-4.6, -1.6, place.y)))
    * mix(0.10, 1.0, beforeLamp);
  vec3 color = mix(IN_SHADE, IN_LIGHT, light) * uPower;
  float alpha = streams(place) * inside * uLevel * mix(0.42, 0.80, beforeLamp)
    * smoothstep(0.8, 2.2, vDistance);

  vec2 fromHand = (place - uHand) / vec2(1.05, 0.62);
  float shadow = exp(-dot(fromHand, fromHand) * 1.5) * uHandShadow;
  alpha = mix(alpha, 1.0, shadow * 0.62);
  color *= 1.0 - shadow * 0.93;
  gl_FragColor = vec4(color, alpha);
}
