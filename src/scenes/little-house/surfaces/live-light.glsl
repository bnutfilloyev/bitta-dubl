/** colour of the surface without light */
uniform sampler2D uAlbedo;
/**
 * More baked light, without colour. Red: sunlight that the room throws back. Green: the lamp in
 * the house. Blue: what the finished house leaves of the soft light.
 */
uniform sampler2D uLightMaps;
/** the brightest value of red and green */
uniform vec2 uLightRange;
uniform vec3 uHouseLampColor;
/** 0..1, how far the sunlight hides the colour of what it falls on */
uniform float uPaleness;
uniform mat4 uWorldToSet;

vec3 positionInSet() {
  return (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
}

/** The grain has to be the same as in the baked light. */
vec3 albedoAt(vec2 uv, float grain, float lensDistance) {
  vec3 albedo = texture2D(uAlbedo, uv).rgb;
  float nearness = 1.0 - smoothstep(1.2, 7.0, lensDistance);
  return albedo * albedo * mix(1.0, 0.80 + 0.40 * grain, nearness * 0.75);
}

vec3 lightMapsAt(vec2 uv) {
  vec3 maps = texture2D(uLightMaps, uv).rgb;
  return maps * maps;
}

/** `open` is the share of the sun that reaches the point, `bounce` and `lamp` are baked. */
vec3 sunAndLampOn(vec3 albedo, vec3 point, vec3 normal, float open, float bounce, float lamp) {
  float lambert = dot(normal, -uSunDirection);
  // a rough surface: the light must not end in a clean line
  lambert += (valueNoise(vPositionWorld * 61.0) - 0.5) * 0.10 * step(0.02, lambert);
  lambert = max(lambert, 0.0);
  float sun = lambert > 0.001 && open > 0.004 ? girihAt(point, 1.0) * open : 0.0;
  // turquoise light on brown clay would look brown, so at dawn it keeps its own colour
  vec3 pale = vec3(dot(albedo, vec3(0.25, 0.6, 0.15))) * 1.12;
  return mix(albedo, pale, uPaleness) * uSunColor * (lambert * sun + PI * bounce * uLightRange.x)
    + albedo * uHouseLampColor * lamp * uLightRange.y;
}
