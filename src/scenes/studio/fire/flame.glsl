/** Four kinds of repeating noise, see noise-texture.ts. */
uniform sampler2D uNoise;

vec3 fireColor(float heat) {
  heat = clamp(heat, 0.0, 1.0);
  return vec3(1.50, 0.235, 0.011) * pow(heat, 1.25) + vec3(1.0, 0.78, 0.13) * pow(heat, 5.0);
}

/**
 * One flame for the picture in the tube and for the fire in front of it. Above 0 = burning.
 * p is in metres from the middle of the glass: x to the right, y up, z out of the glass.
 */
float flame(vec3 p, float time, float reach, float lean) {
  float height = p.y + 0.28;
  float loose = smoothstep(-0.05, 0.70, height);

  vec2 slow = textureLod(uNoise, vec2(p.x * 0.55 + p.z * 0.7, p.y * 0.40 - time * 0.36), 0.0).rg;
  vec2 fast =
    textureLod(uNoise, vec2(p.x * 1.5 - p.z * 0.9 + 0.37, p.y * 0.95 - time * 0.80), 0.0).gb;
  vec2 sway = ((slow - 0.5) * 0.34 + (fast - 0.5) * 0.17) * loose;
  float x = p.x + sway.x - lean * max(height - 0.3, 0.0) * (0.5 + height * 0.5);
  float z = p.z + sway.y * 0.6;

  float tongues =
    textureLod(uNoise, vec2(x * 1.25 + z * 0.8 + 0.13, p.y * 0.30 - time * 0.62), 0.0).g * 0.62
    + textureLod(uNoise, vec2(x * 2.9 - z * 1.3, p.y * 0.72 - time * 1.20), 0.0).b * 0.38;
  float side = abs(x) / 0.40;
  return (tongues - 0.5) * 3.1 + 0.50 - height / reach - side * side * side * 0.40;
}
