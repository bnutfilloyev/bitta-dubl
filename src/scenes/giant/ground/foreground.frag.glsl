uniform sampler2D uNoise;
uniform float uTime, uPower, uLevel;
varying vec3 vPosition;

void main() {
  vec2 place = vPosition.xz;
  float clouds = texture2D(uNoise, place * vec2(0.16, 0.30)).r;
  vec2 rippleUv = place * vec2(0.55, 1.3) + clouds * 0.12 - vec2(uTime * 0.02, 0.0);
  float ripples = texture2D(uNoise, rippleUv).g;
  // light near the set, dark towards the lens
  float light = 1.0 - smoothstep(-1.35, 0.95, place.y + (clouds - 0.5) * 2.6);
  vec3 color = mix(
    vec3(0.006, 0.0045, 0.0018),
    vec3(0.120, 0.080, 0.022) * (0.55 + 0.75 * ripples),
    light * light
  );
  float edges = (1.0 - smoothstep(3.2, 5.1, place.y)) * (1.0 - smoothstep(5.5, 7.5, abs(place.x)));
  gl_FragColor = vec4(color * uPower, uLevel * edges);
}
