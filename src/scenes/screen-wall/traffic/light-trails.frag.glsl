uniform float uIntensity;
varying vec2 vPlace;
varying vec4 vColor;
varying float vBrightness;

void main() {
  float across = abs(vPlace.y);
  float core = exp(-across * across * 34.0);
  float halo = exp(-across * across * 5.0) * 0.16 * (1.0 - across);
  float ends = pow(smoothstep(0.0, 0.92, vPlace.x), 1.6)
    * (1.0 - smoothstep(0.985, 1.0, vPlace.x));
  vec3 color = vColor.rgb * (core * 1.45 + halo * 0.6)
    + vec3(1.0, 0.80, 0.45) * core * core * vColor.w;
  gl_FragColor = vec4(color * ends * vBrightness * uIntensity, 1.0);
}
